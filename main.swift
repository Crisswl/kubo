import Cocoa
import WebKit
import CryptoKit
import EventKit
import UniformTypeIdentifiers

// Kubo · contenedor nativo de macOS.
// - Carga el HTML embebido en un WKWebView sin acceso a red; solo el icono opcional
//   del banco se descarga bajo petición del usuario mediante URLSession efímera.
// - Para vincular pagos programados con el Calendario de Apple usa EventKit y pide
//   permiso de acceso completo a Calendario únicamente cuando el usuario lo solicita;
//   crea, actualiza y elimina solo los eventos creados por Kubo.
// - Cifra los datos en reposo con AES-256-GCM y una clave local protegida por permisos.
// - No usa el Llavero de macOS; el único permiso del sistema que puede pedir es Calendario.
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
    lazy var eventStore = EKEventStore()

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
        case "fetch-site-icon":
            if let id = body["id"] as? String, let url = body["url"] as? String {
                fetchSiteIcon(requestId: id, rawUrl: url)
            }
        case "calendar-sync":
            if let id = body["id"] as? String, let action = body["action"] as? String,
               let items = body["items"] as? [[String: Any]] {
                calendarSync(requestId: id, action: action, items: items)
            }
        default:
            break
        }
    }

    // MARK: - Calendario de Apple (EventKit, solo bajo petición del usuario)

    func calendarError(_ message: String) -> NSError {
        NSError(domain: "KuboCalendar", code: 1, userInfo: [NSLocalizedDescriptionKey: message])
    }

    func sendCalendarResult(id: String, payload: [String: Any]) {
        let json: String
        if let data = try? JSONSerialization.data(withJSONObject: payload, options: []),
           let text = String(data: data, encoding: .utf8) {
            json = text
        } else {
            json = "{\"ok\":false,\"error\":\"No se pudo preparar la respuesta de Calendario.\"}"
        }
        let js = "window.__KUBO_CALENDAR_RESULT__ && window.__KUBO_CALENDAR_RESULT__(" + jsStringLiteral(id) + "," + json + ")"
        DispatchQueue.main.async { [weak self] in self?.webView?.evaluateJavaScript(js, completionHandler: nil) }
    }

    func calendarPermissionError(_ detail: String) -> String {
        return detail + " Actívalo en Ajustes del Sistema → Privacidad y seguridad → Calendarios."
    }

    func ensureCalendarAccess(_ completion: @escaping (Bool, String?) -> Void) {
        let status = EKEventStore.authorizationStatus(for: .event)
        if #available(macOS 14.0, *) {
            if status == .fullAccess {
                completion(true, nil)
                return
            }
            if status == .denied || status == .restricted {
                completion(false, calendarPermissionError("Kubo no tiene permiso para acceder a Calendario."))
                return
            }
            if status == .writeOnly {
                completion(false, calendarPermissionError("Kubo necesita acceso completo a Calendario para actualizar o quitar eventos."))
                return
            }
            eventStore.requestFullAccessToEvents { [weak self] granted, error in
                DispatchQueue.main.async {
                    if granted { completion(true, nil) }
                    else {
                        let base = error?.localizedDescription ?? "Kubo no tiene permiso para acceder a Calendario."
                        completion(false, self?.calendarPermissionError(base) ?? base)
                    }
                }
            }
        } else {
            if status == .authorized {
                completion(true, nil)
                return
            }
            if status == .denied || status == .restricted {
                completion(false, calendarPermissionError("Kubo no tiene permiso para acceder a Calendario."))
                return
            }
            eventStore.requestAccess(to: .event) { [weak self] granted, error in
                DispatchQueue.main.async {
                    if granted { completion(true, nil) }
                    else {
                        let base = error?.localizedDescription ?? "Kubo no tiene permiso para acceder a Calendario."
                        completion(false, self?.calendarPermissionError(base) ?? base)
                    }
                }
            }
        }
    }

    func intValue(_ value: Any?) -> Int? {
        if let n = value as? NSNumber { return n.intValue }
        if let i = value as? Int { return i }
        if let s = value as? String { return Int(s) }
        return nil
    }

    func writableCalendar() -> EKCalendar? {
        if let def = eventStore.defaultCalendarForNewEvents, def.allowsContentModifications { return def }
        return eventStore.calendars(for: .event).first { $0.allowsContentModifications }
    }

    func parseCalendarDate(_ value: String, hour: Int, minute: Int) -> Date? {
        let parts = value.split(separator: "-", omittingEmptySubsequences: false)
        guard parts.count == 3, let y = Int(parts[0]), let m = Int(parts[1]), let d = Int(parts[2]),
              y >= 2000, y <= 2200, m >= 1, m <= 12, d >= 1, d <= 31 else { return nil }
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone.current
        var comps = DateComponents()
        comps.year = y; comps.month = m; comps.day = d; comps.hour = hour; comps.minute = minute; comps.second = 0
        guard let date = cal.date(from: comps) else { return nil }
        let back = cal.dateComponents([.year, .month, .day, .hour, .minute], from: date)
        guard back.year == y, back.month == m, back.day == d, back.hour == hour, back.minute == minute else { return nil }
        return date
    }

    func removeCalendarEvent(_ identifier: String) {
        guard !identifier.isEmpty, identifier.count <= 300,
              let event = eventStore.event(withIdentifier: identifier) else { return }
        guard (event.notes ?? "").contains("Creado desde Kubo") else { return }
        try? eventStore.remove(event, span: .futureEvents, commit: true)
    }

    func createCalendarEvents(for item: [String: Any], calendar: EKCalendar) throws -> [String] {
        let title = String(((item["title"] as? String) ?? "").trimmingCharacters(in: .whitespacesAndNewlines).prefix(200))
        guard !title.isEmpty else { throw calendarError("El pago no tiene título.") }
        var notes = String(((item["notes"] as? String) ?? "").prefix(2000))
        if !notes.contains("Creado desde Kubo") { notes += (notes.isEmpty ? "" : "\n") + "Creado desde Kubo" }
        guard let specs = item["events"] as? [[String: Any]], !specs.isEmpty, specs.count <= 48 else {
            throw calendarError("El pago no tiene fechas válidas para Calendario.")
        }
        var created: [String] = []
        do {
            for spec in specs {
                guard let dateStr = spec["date"] as? String else { throw calendarError("Fecha de pago no válida.") }
                let hour = max(0, min(23, intValue(spec["hour"]) ?? 9))
                let minute = max(0, min(59, intValue(spec["minute"]) ?? 0))
                let duration = max(5, min(240, intValue(spec["durationMinutes"]) ?? 30))
                guard let start = parseCalendarDate(dateStr, hour: hour, minute: minute) else {
                    throw calendarError("Fecha de pago no válida.")
                }
                let event = EKEvent(eventStore: eventStore)
                event.calendar = calendar
                event.title = title
                event.notes = notes
                event.startDate = start
                event.endDate = start.addingTimeInterval(TimeInterval(duration * 60))
                event.addAlarm(EKAlarm(relativeOffset: -30 * 60))
                if let rec = spec["recurrence"] as? [String: Any], let freq = rec["frequency"] as? String {
                    let day = intValue(rec["dayOfMonth"]) ?? 1
                    guard day >= 1 && day <= 31 else { throw calendarError("Día de repetición no válido.") }
                    let rule: EKRecurrenceRule
                    if freq == "yearly" {
                        let month = intValue(rec["month"]) ?? 1
                        guard month >= 1 && month <= 12 else { throw calendarError("Mes de repetición no válido.") }
                        rule = EKRecurrenceRule(recurrenceWith: .yearly, interval: 1, daysOfTheWeek: nil, daysOfTheMonth: [NSNumber(value: day)], monthsOfTheYear: [NSNumber(value: month)], weeksOfTheYear: nil, daysOfTheYear: nil, setPositions: nil, end: nil)
                    } else {
                        rule = EKRecurrenceRule(recurrenceWith: .monthly, interval: 1, daysOfTheWeek: nil, daysOfTheMonth: [NSNumber(value: day)], monthsOfTheYear: nil, weeksOfTheYear: nil, daysOfTheYear: nil, setPositions: nil, end: nil)
                    }
                    event.recurrenceRules = [rule]
                }
                try eventStore.save(event, span: .thisEvent, commit: true)
                if let eid = event.eventIdentifier { created.append(eid) }
            }
        } catch {
            for eid in created { removeCalendarEvent(eid) }
            throw error
        }
        guard !created.isEmpty else { throw calendarError("No se pudo crear el evento en Calendario.") }
        return created
    }

    func calendarSync(requestId: String, action: String, items: [[String: Any]]) {
        guard action == "save" || action == "remove", items.count <= 200 else {
            sendCalendarResult(id: requestId, payload: ["ok": false, "error": "Solicitud de Calendario no válida."])
            return
        }
        ensureCalendarAccess { [weak self] granted, error in
            guard let self = self else { return }
            guard granted else {
                self.sendCalendarResult(id: requestId, payload: ["ok": false, "error": error ?? "Kubo no tiene permiso para acceder a Calendario."])
                return
            }
            var results: [[String: Any]] = []
            if action == "remove" {
                for item in items {
                    let rid = String((item["recurringId"] as? String) ?? "")
                    let ids = (item["eventIds"] as? [String]) ?? []
                    for eid in ids.prefix(60) { self.removeCalendarEvent(eid) }
                    results.append(["recurringId": rid, "eventIds": []])
                }
                self.sendCalendarResult(id: requestId, payload: ["ok": true, "results": results])
                return
            }
            let calendar = self.writableCalendar()
            for item in items {
                let rid = String((item["recurringId"] as? String) ?? "")
                let oldIds = (item["eventIds"] as? [String]) ?? []
                for eid in oldIds.prefix(60) { self.removeCalendarEvent(eid) }
                guard let calendar = calendar else {
                    results.append(["recurringId": rid, "eventIds": [], "error": "No hay un calendario modificable en la app Calendario."])
                    continue
                }
                do {
                    let newIds = try self.createCalendarEvents(for: item, calendar: calendar)
                    results.append(["recurringId": rid, "eventIds": newIds])
                } catch {
                    results.append(["recurringId": rid, "eventIds": [], "error": error.localizedDescription])
                }
            }
            self.sendCalendarResult(id: requestId, payload: ["ok": true, "results": results])
        }
    }

    // MARK: - Icono del sitio (solo bajo petición del usuario)

    func safeSiteURL(_ raw: String) -> URL? {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, trimmed.count <= 200, trimmed.rangeOfCharacter(from: .whitespacesAndNewlines) == nil else { return nil }
        var candidate = trimmed
        if !candidate.contains("://") { candidate = "https://" + candidate }
        guard let url = URL(string: candidate), url.scheme?.lowercased() == "https" else { return nil }
        guard let host = url.host?.lowercased(), host.contains("."), !host.hasPrefix("."), !host.hasSuffix(".") else { return nil }
        if url.user != nil || url.password != nil { return nil }
        if host == "localhost" || host.hasSuffix(".local") || host == "127.0.0.1" || host == "::1" || host.hasPrefix("10.") || host.hasPrefix("192.168.") || host.hasPrefix("169.254.") { return nil }
        let parts = host.split(separator: ".").compactMap { Int($0) }
        if parts.count == 4 && parts[0] == 172 && (16...31).contains(parts[1]) { return nil }
        return url
    }

    func decodeHTMLEntities(_ value: String) -> String {
        return value
            .replacingOccurrences(of: "&amp;", with: "&")
            .replacingOccurrences(of: "&#38;", with: "&")
            .replacingOccurrences(of: "&#x26;", with: "&", options: .caseInsensitive)
    }

    func tagAttributes(_ tag: String) -> [String: String] {
        var attrs: [String: String] = [:]
        guard let re = try? NSRegularExpression(pattern: "([a-zA-Z_:][-a-zA-Z0-9_:.]*)\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", options: []) else { return attrs }
        let ns = tag as NSString
        for match in re.matches(in: tag, options: [], range: NSRange(location: 0, length: ns.length)) {
            let key = ns.substring(with: match.range(at: 1)).lowercased()
            for index in 2...4 {
                let range = match.range(at: index)
                if range.location != NSNotFound {
                    attrs[key] = decodeHTMLEntities(ns.substring(with: range))
                    break
                }
            }
        }
        return attrs
    }

    func siteIconCandidates(html: String, baseURL: URL, originURL: URL) -> [URL] {
        var scored: [(Int, URL)] = []
        if let linkRe = try? NSRegularExpression(pattern: "<link\\b[^>]*>", options: [.caseInsensitive]), !html.isEmpty {
            let ns = html as NSString
            for match in linkRe.matches(in: html, options: [], range: NSRange(location: 0, length: ns.length)) {
                let attrs = tagAttributes(ns.substring(with: match.range))
                guard let rel = attrs["rel"]?.lowercased(), let href = attrs["href"], !href.isEmpty else { continue }
                if rel.contains("mask-icon") || rel.contains("stylesheet") || rel.contains("preload") { continue }
                let isApple = rel.contains("apple-touch-icon")
                let words = rel.split(whereSeparator: { $0 == " " || $0 == "\t" || $0 == "\n" }).map(String.init)
                let isIcon = words.contains("icon") || rel.contains("shortcut icon") || isApple
                guard isIcon else { continue }
                let type = attrs["type"]?.lowercased() ?? ""
                let lowerHref = href.lowercased()
                if type.contains("svg") || lowerHref.hasSuffix(".svg") || lowerHref.contains(".svg?") { continue }
                guard let resolved = URL(string: href, relativeTo: baseURL)?.absoluteURL else { continue }
                let scheme = resolved.scheme?.lowercased() ?? ""
                guard scheme == "https" || scheme == "http" else { continue }
                var score = isApple ? 1000 : 100
                if let sizes = attrs["sizes"] {
                    for part in sizes.lowercased().split(separator: " ") {
                        let dims = part.split(separator: "x")
                        if dims.count == 2, let width = Int(dims[0]) { score += min(width, 512) }
                    }
                }
                scored.append((score, resolved))
            }
        }
        scored.sort { $0.0 > $1.0 }
        var result: [URL] = []
        var seen = Set<String>()
        for (_, url) in scored where !seen.contains(url.absoluteString) {
            seen.insert(url.absoluteString)
            result.append(url)
        }
        if let scheme = originURL.scheme, let host = originURL.host {
            var components = URLComponents()
            components.scheme = scheme
            components.host = host
            components.port = originURL.port
            for path in ["/apple-touch-icon.png", "/apple-touch-icon-precomposed.png", "/favicon.ico"] {
                components.path = path
                if let url = components.url, !seen.contains(url.absoluteString) {
                    seen.insert(url.absoluteString)
                    result.append(url)
                }
            }
        }
        return result
    }

    func siteIconDataURI(from data: Data) -> String? {
        guard let image = NSImage(data: data), let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil) else { return nil }
        let width = cg.width, height = cg.height
        guard width > 0, height > 0 else { return nil }
        let side = min(256, max(width, height))
        let scale = CGFloat(side) / CGFloat(max(width, height))
        let drawW = CGFloat(width) * scale, drawH = CGFloat(height) * scale
        let drawRect = CGRect(x: (CGFloat(side) - drawW) / 2, y: (CGFloat(side) - drawH) / 2, width: drawW, height: drawH)
        let colorSpace = CGColorSpaceCreateDeviceRGB()
        let bitmapInfo = CGImageAlphaInfo.premultipliedLast.rawValue
        guard let ctx = CGContext(data: nil, width: side, height: side, bitsPerComponent: 8, bytesPerRow: 0, space: colorSpace, bitmapInfo: bitmapInfo) else { return nil }
        ctx.interpolationQuality = .high
        ctx.clear(CGRect(x: 0, y: 0, width: side, height: side))
        ctx.draw(cg, in: drawRect)
        if let out = ctx.makeImage() {
            let rep = NSBitmapImageRep(cgImage: out)
            if let png = rep.representation(using: .png, properties: [:]) {
                let uri = "data:image/png;base64," + png.base64EncodedString()
                if uri.count > 30 && uri.count <= 480000 { return uri }
            }
        }
        if let flat = CGContext(data: nil, width: side, height: side, bitsPerComponent: 8, bytesPerRow: 0, space: colorSpace, bitmapInfo: bitmapInfo) {
            flat.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
            flat.fill(CGRect(x: 0, y: 0, width: side, height: side))
            flat.interpolationQuality = .high
            flat.draw(cg, in: drawRect)
            if let out = flat.makeImage(), let jpg = NSBitmapImageRep(cgImage: out).representation(using: .jpeg, properties: [.compressionFactor: 0.86]) {
                let uri = "data:image/jpeg;base64," + jpg.base64EncodedString()
                if uri.count > 30 && uri.count <= 480000 { return uri }
            }
        }
        return nil
    }

    func sendSiteIconResult(id: String, data: String?, error: String?) {
        let js = "window.__KUBO_SITE_ICON__ && window.__KUBO_SITE_ICON__(" + jsStringLiteral(id) + "," + (data.map(jsStringLiteral) ?? "null") + "," + (error.map(jsStringLiteral) ?? "null") + ")"
        DispatchQueue.main.async { [weak self] in self?.webView?.evaluateJavaScript(js, completionHandler: nil) }
    }

    func fetchSiteIcon(requestId: String, rawUrl: String) {
        guard let origin = safeSiteURL(rawUrl) else {
            sendSiteIconResult(id: requestId, data: nil, error: "Solo se pueden obtener iconos de direcciones HTTPS válidas.")
            return
        }
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 10
        config.timeoutIntervalForResource = 18
        config.requestCachePolicy = .reloadIgnoringLocalCacheData
        config.httpCookieStorage = nil
        config.httpShouldSetCookies = false
        config.urlCache = nil
        config.httpAdditionalHeaders = [
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15 Kubo/1.0",
            "Accept": "text/html,application/xhtml+xml,image/png,image/jpeg,image/webp,image/gif,image/x-icon,*/*;q=0.8",
            "Accept-Language": "es-MX,es;q=0.9,en;q=0.6"
        ]
        let session = URLSession(configuration: config)
        var pageRequest = URLRequest(url: origin)
        pageRequest.timeoutInterval = 10
        session.dataTask(with: pageRequest) { [weak self] data, response, _ in
            guard let self = self else { session.invalidateAndCancel(); return }
            var candidates: [URL] = []
            if let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode), let data = data, data.count <= 4_000_000 {
                let html = String(data: data, encoding: .utf8) ?? String(data: data, encoding: .isoLatin1) ?? ""
                candidates = self.siteIconCandidates(html: html, baseURL: http.url ?? origin, originURL: origin)
            }
            for fallback in self.siteIconCandidates(html: "", baseURL: origin, originURL: origin) where !candidates.contains(where: { $0.absoluteString == fallback.absoluteString }) {
                candidates.append(fallback)
            }
            self.trySiteIconCandidate(candidates, index: 0, session: session, requestId: requestId)
        }.resume()
    }

    func trySiteIconCandidate(_ urls: [URL], index: Int, session: URLSession, requestId: String) {
        guard index < urls.count else {
            session.finishTasksAndInvalidate()
            sendSiteIconResult(id: requestId, data: nil, error: "No se encontró un icono en ese sitio web. Puedes subir una imagen propia.")
            return
        }
        var request = URLRequest(url: urls[index])
        request.timeoutInterval = 7
        request.setValue("image/*,*/*;q=0.8", forHTTPHeaderField: "Accept")
        session.dataTask(with: request) { [weak self] data, response, _ in
            guard let self = self else { session.invalidateAndCancel(); return }
            if let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode), let data = data, !data.isEmpty, data.count <= 3_000_000, let uri = self.siteIconDataURI(from: data) {
                session.finishTasksAndInvalidate()
                self.sendSiteIconResult(id: requestId, data: uri, error: nil)
            } else {
                self.trySiteIconCandidate(urls, index: index + 1, session: session, requestId: requestId)
            }
        }.resume()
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

    // Selector de imágenes local para <input type="file"> (foto de perfil o imagen del banco).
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
