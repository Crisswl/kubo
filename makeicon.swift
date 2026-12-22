import AppKit

// Genera un icono propio para Kubo (sin recursos externos).
let px = 1024
let outURL = URL(fileURLWithPath: "build/icon-1024.png")
try? FileManager.default.createDirectory(atPath: "build", withIntermediateDirectories: true)

guard let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: px, pixelsHigh: px, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0) else {
    exit(1)
}
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
guard let ctx = NSGraphicsContext.current else { exit(1) }
ctx.imageInterpolation = .high
NSColor.clear.setFill()
NSRect(x: 0, y: 0, width: px, height: px).fill()

// Sombra suave
let inset: CGFloat = 84
let body = NSRect(x: inset, y: inset, width: CGFloat(px) - inset * 2, height: CGFloat(px) - inset * 2)
let shadow = NSShadow()
shadow.shadowColor = NSColor(calibratedRed: 0.18, green: 0.04, blue: 0.12, alpha: 0.45)
shadow.shadowBlurRadius = 42
shadow.shadowOffset = NSSize(width: 0, height: -16)
NSGraphicsContext.saveGraphicsState()
shadow.set()
let shape = NSBezierPath(roundedRect: body, xRadius: 224, yRadius: 224)
NSColor(calibratedRed: 0.34, green: 0.09, blue: 0.2, alpha: 1).setFill()
shape.fill()
NSGraphicsContext.restoreGraphicsState()

// Degradado vino -> morado -> carbón
NSGraphicsContext.saveGraphicsState()
shape.addClip()
let grad = NSGradient(colors: [
    NSColor(calibratedRed: 0.63, green: 0.19, blue: 0.35, alpha: 1),
    NSColor(calibratedRed: 0.42, green: 0.13, blue: 0.3, alpha: 1),
    NSColor(calibratedRed: 0.16, green: 0.1, blue: 0.17, alpha: 1)
])
grad?.draw(in: shape, angle: -62)
// Brillo superior
let glow = NSGradient(colors: [NSColor(white: 1, alpha: 0.26), NSColor(white: 1, alpha: 0)])
glow?.draw(in: NSBezierPath(ovalIn: NSRect(x: 120, y: 560, width: 800, height: 480)), relativeCenterPosition: NSPoint(x: 0, y: -0.2))
// Círculo decorativo
let ring = NSBezierPath(ovalIn: NSRect(x: 520, y: 410, width: 500, height: 500))
NSColor(white: 1, alpha: 0.07).setStroke()
ring.lineWidth = 44
ring.stroke()
NSGraphicsContext.restoreGraphicsState()

// Monograma K
let font = NSFont.systemFont(ofSize: 510, weight: .heavy)
let attrs: [NSAttributedString.Key: Any] = [
    .font: font,
    .foregroundColor: NSColor(calibratedRed: 1, green: 0.98, blue: 0.99, alpha: 0.97),
    .kern: -18
]
let text = NSAttributedString(string: "K", attributes: attrs)
let bounds = text.boundingRect(with: NSSize(width: 2000, height: 2000), options: [.usesLineFragmentOrigin, .usesFontLeading])
let tx = (CGFloat(px) - bounds.width) / 2 - bounds.origin.x
let ty = (CGFloat(px) - bounds.height) / 2 - bounds.origin.y - 8
text.draw(at: NSPoint(x: tx, y: ty))

NSGraphicsContext.restoreGraphicsState()
guard let png = rep.representation(using: .png, properties: [:]) else { exit(1) }
try png.write(to: outURL)
print("Icono generado")
