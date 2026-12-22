import Cocoa
import WebKit
import CryptoKit
import UniformTypeIdentifiers

// Kubo · contenedor nativo de macOS.
// - Carga el HTML embebido en un WKWebView sin acceso a red.
// - Cifra los datos en reposo con AES-256-GCM y una clave local protegida por permisos.
// - No usa el Llavero de macOS ni solicita permisos del sistema.
// - El almacenamiento web es no persistente: no quedan copias en claro.

let kuboBundleHTML = "kubo"

func jsStringLiteral(_ value: String) -> String {
    if let data = try? JSONSerialization.data(withJSONObject: [value], options: []),
       let text = String(data: data, encoding: .utf8) {
        return String(text.dropFirst().dropLast())
    }
    return "null"
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    var window: NSWindow!
    var webView: WKWebView!
    var key: SymmetricKey?
    var terminationPending = false
    var htmlURL: URL?

    let fileManager = FileManager.default
    lazy var dataDir: URL = {
        if let override = ProcessInfo.processInfo.environment["KUBO_DATA_DIR"], !override.isEmpty {
            return URL(fileURLWithPath: override, isDirectory: true)
        }
        let base = fileManager.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
            ?? URL(fileURLWithPath: NSHomeDirectory()).appendingPathComponent("Library/Application Support", isDirectory: true)
        return base.appendingPathComponent("Kubo", isDirectory: true)
    }()
    lazy var testJS: String? = {
        guard let path = ProcessInfo.processInfo.environment["KUBO_TEST_JS"], !path.isEmpty else { return nil }
        return try? String(contentsOfFile: path, encoding: .utf8)
    }()
    var didRunTest = false
    var dataFile: URL { dataDir.appendingPathComponent("data.enc") }
    var keyFile: URL { dataDir.appendingPathComponent(".key") }

    // MARK: - Arranque

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.regular)
        setupMenu()
        prepareDirectory()
        key = loadOrCreateKey()
        if key == nil { log("No se pudo obtener la clave de cifrado") }
        let seed = readEncrypted()

        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        config.defaultWebpagePreferences.allowsContentJavaScript = true
        config.mediaTypesRequiringUserActionForPlayback = .all
        if config.preferences.responds(to: Selector(("setDeveloperExtrasEnabled:"))) {
            config.preferences.setValue(false, forKey: "developerExtrasEnabled")
        }

        let controller = WKUserContentController()
        controller.add(self, name: "kubo")
        let source = "window.__KUBO_NATIVE__ = true; window.__KUBO_NATIVE_DATA__ = " + (seed.map(jsStringLiteral) ?? "null") + ";"
        controller.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController = controller

        let rect = NSRect(x: 0, y: 0, width: 1280, height: 860)
        window = NSWindow(contentRect: rect, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Kubo"
        window.minSize = NSSize(width: 1000, height: 680)
        window.isReleasedWhenClosed = false
        window.tabbingMode = .disallowed
        // Las capturas y grabaciones de pantalla están permitidas.
        window.sharingType = .readOnly
        window.backgroundColor = NSColor(calibratedRed: 0.949, green: 0.949, blue: 0.969, alpha: 1)
        window.center()

        let content = window.contentView!
        webView = WKWebView(frame: content.bounds, configuration: config)
        webView.autoresizingMask = [.width, .height]
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = false
        webView.allowsMagnification = false
        content.addSubview(webView)

        guard let url = Bundle.main.url(forResource: kuboBundleHTML, withExtension: "html") else {
            log("No se encontró kubo.html en el paquete")
            NSApp.terminate(nil)
            return
        }
        htmlURL = url
        webView.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
        window.makeKey()

        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(appResignedActive), name: NSApplication.didResignActiveNotification, object: nil)
        nc.addObserver(self, selector: #selector(appBecameActive), name: NSApplication.didBecomeActiveNotification, object: nil)
        nc.addObserver(self, selector: #selector(appHidden), name: NSApplication.didHideNotification, object: nil)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        window?.makeKeyAndOrderFront(nil)
        return true
    }

    func applicationDidBecomeActive(_ notification: Notification) {
        if let window = window, !window.isKeyWindow {
            window.makeKeyAndOrderFront(nil)
        }
    }

    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        if terminationPending { return .terminateNow }
        terminationPending = true
        guard let webView = webView else { return .terminateNow }
        webView.evaluateJavaScript("window.kubo && window.kubo.snapshot ? window.kubo.snapshot() : null") { [weak self] result, _ in
            if let json = result as? String, json != "null", !json.isEmpty {
                _ = self?.writeEncrypted(json)
            }
            sender.reply(toApplicationShouldTerminate: true)
        }
        return .terminateLater
    }

    // MARK: - Notificaciones de la app

    @objc func appResignedActive() {
        webView?.evaluateJavaScript("window.kubo && window.kubo.onAppBlur && window.kubo.onAppBlur()", completionHandler: nil)
    }
    @objc func appBecameActive() {
        webView?.evaluateJavaScript("window.kubo && window.kubo.onAppShow && window.kubo.onAppShow()", completionHandler: nil)
    }
    @objc func appHidden() {
        webView?.evaluateJavaScript("window.kubo && window.kubo.onAppHide && window.kubo.onAppHide()", completionHandler: nil)
    }

    // MARK: - Menú

    func setupMenu() {
        let main = NSMenu()

        let appItem = NSMenuItem()
        main.addItem(appItem)
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "Acerca de Kubo", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        let lockItem = NSMenuItem(title: "Bloquear Kubo", action: #selector(lockKubo), keyEquivalent: "l")
        lockItem.target = self
        appMenu.addItem(lockItem)
        let privacyItem = NSMenuItem(title: "Ocultar o mostrar montos", action: #selector(toggleAmounts), keyEquivalent: "b")
        privacyItem.target = self
        appMenu.addItem(privacyItem)
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Ocultar Kubo", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        appMenu.addItem(withTitle: "Salir de Kubo", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu

        let editItem = NSMenuItem()
        main.addItem(editItem)
        let editMenu = NSMenu(title: "Edición")
        editMenu.addItem(withTitle: "Deshacer", action: Selector(("undo:")), keyEquivalent: "z")
        let redo = NSMenuItem(title: "Rehacer", action: Selector(("redo:")), keyEquivalent: "z")
        redo.keyEquivalentModifierMask = [.command, .shift]
        editMenu.addItem(redo)
        editMenu.addItem(.separator())
        editMenu.addItem(withTitle: "Cortar", action: Selector(("cut:")), keyEquivalent: "x")
        editMenu.addItem(withTitle: "Copiar", action: Selector(("copy:")), keyEquivalent: "c")
        editMenu.addItem(withTitle: "Pegar", action: Selector(("paste:")), keyEquivalent: "v")
        editMenu.addItem(withTitle: "Seleccionar todo", action: Selector(("selectAll:")), keyEquivalent: "a")
        editItem.submenu = editMenu

        let windowItem = NSMenuItem()
        main.addItem(windowItem)
        let windowMenu = NSMenu(title: "Ventana")
        windowMenu.addItem(withTitle: "Minimizar", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        windowMenu.addItem(withTitle: "Zoom", action: #selector(NSWindow.performZoom(_:)), keyEquivalent: "")
        windowMenu.addItem(.separator())
        windowMenu.addItem(withTitle: "Traer todo al frente", action: #selector(NSApplication.arrangeInFront(_:)), keyEquivalent: "")
        windowItem.submenu = windowMenu
        NSApp.windowsMenu = windowMenu

        NSApp.mainMenu = main
    }

    @objc func lockKubo() {
        webView?.evaluateJavaScript("window.kubo && window.kubo.lock()", completionHandler: nil)
    }
    @objc func toggleAmounts() {
        webView?.evaluateJavaScript("window.kubo && window.kubo.togglePrivacy()", completionHandler: nil)
    }

    // MARK: - WKScriptMessageHandler

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "kubo", let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        switch type {
        case "save":
            if let payload = body["payload"] as? String { _ = writeEncrypted(payload) }
        case "clear":
            clearData()
        case "theme":
            let dark = (body["theme"] as? String) == "dark"
            DispatchQueue.main.async {
                self.window.backgroundColor = dark
                    ? NSColor(calibratedRed: 0.067, green: 0.063, blue: 0.082, alpha: 1)
                    : NSColor(calibratedRed: 0.949, green: 0.949, blue: 0.969, alpha: 1)
            }
        case "log":
            if let text = body["message"] as? String { log(String(text.prefix(400))) }
        case "quit":
            DispatchQueue.main.async { NSApp.terminate(nil) }
        default:
            break
        }
    }

    // MARK: - Navegación restringida

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url, let allowed = htmlURL else {
            decisionHandler(.cancel)
            return
        }
        if url.isFileURL && url.standardizedFileURL.path == allowed.standardizedFileURL.path {
            decisionHandler(.allow)
        } else {
            decisionHandler(.cancel)
        }
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        nil
    }

    // Selector de fotos local para <input type="file"> (foto de perfil).
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.canChooseFiles = true
        panel.canChooseDirectories = false
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.allowedContentTypes = [.png, .jpeg, .webP, .gif]
        panel.beginSheetModal(for: window) { response in
            completionHandler(response == .OK ? panel.urls : nil)
        }
    }

    // Arnés de pruebas local (solo se activa con KUBO_TEST_JS; no se usa en la app normal).
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard !didRunTest, let js = testJS else { return }
        didRunTest = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            webView.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { [weak self] result in
                switch result {
                case .success(let value): self?.log("TEST_RESULT: \(value ?? "nil")")
                case .failure(let error): self?.log("TEST_ERROR: \(error.localizedDescription)")
                }
                if ProcessInfo.processInfo.environment["KUBO_TEST_QUIT"] == "1" {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { NSApp.terminate(nil) }
                }
            }
        }
    }

    // MARK: - Cifrado y almacenamiento

    func prepareDirectory() {
        do {
            try fileManager.createDirectory(at: dataDir, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
            try? fileManager.setAttributes([.posixPermissions: 0o700], ofItemAtPath: dataDir.path)
        } catch {
            log("No se pudo crear la carpeta de datos")
        }
    }

    func setPermissions(_ url: URL, _ perms: Int) {
        try? fileManager.setAttributes([.posixPermissions: perms], ofItemAtPath: url.path)
    }

    // La clave vive solo en la carpeta privada de datos de Kubo (permisos 0600).
    // No se usa el Llavero para evitar solicitudes de acceso en builds locales sin notarizar.
    func loadOrCreateKey() -> SymmetricKey? {
        return fileKey()
    }

    func fileKey() -> SymmetricKey? {
        if let data = try? Data(contentsOf: keyFile), data.count == 32 {
            return SymmetricKey(data: data)
        }
        var bytes = [UInt8](repeating: 0, count: 32)
        guard SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess else { return nil }
        let data = Data(bytes)
        do {
            try data.write(to: keyFile, options: [.atomic])
            setPermissions(keyFile, 0o600)
            return SymmetricKey(data: data)
        } catch {
            log("No se pudo guardar la clave local")
            return nil
        }
    }

    func readEncrypted() -> String? {
        guard let key = key else { return nil }
        guard fileManager.fileExists(atPath: dataFile.path) else { return nil }
        do {
            let data = try Data(contentsOf: dataFile)
            let box = try AES.GCM.SealedBox(combined: data)
            let plain = try AES.GCM.open(box, using: key)
            return String(data: plain, encoding: .utf8)
        } catch {
            let stamp = Int(Date().timeIntervalSince1970)
            let corrupt = dataDir.appendingPathComponent("data.corrupt-\(stamp).enc")
            try? fileManager.moveItem(at: dataFile, to: corrupt)
            log("El archivo de datos no se pudo descifrar; se conservó aparte")
            return nil
        }
    }

    @discardableResult
    func writeEncrypted(_ json: String) -> Bool {
        guard let key = key, let plain = json.data(using: .utf8), plain.count < 8_000_000 else { return false }
        guard (try? JSONSerialization.jsonObject(with: plain, options: [])) != nil else { return false }
        do {
            prepareDirectory()
            let sealed = try AES.GCM.seal(plain, using: key)
            guard let combined = sealed.combined else { return false }
            try combined.write(to: dataFile, options: [.atomic])
            setPermissions(dataFile, 0o600)
            return true
        } catch {
            log("No se pudieron guardar los datos cifrados")
            return false
        }
    }

    func clearData() {
        try? fileManager.removeItem(at: dataFile)
        if let items = try? fileManager.contentsOfDirectory(at: dataDir, includingPropertiesForKeys: nil) {
            for item in items where item.lastPathComponent.hasPrefix("data.corrupt-") {
                try? fileManager.removeItem(at: item)
            }
        }
    }

    func log(_ text: String) {
        fputs("Kubo: \(text)\n", stderr)
    }
}

let application = NSApplication.shared
let delegate = AppDelegate()
application.delegate = delegate
application.run()
