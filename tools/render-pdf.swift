// Renders each page of a PDF to PNG for checking the layout.
// Usage: swiftc -module-cache-path "$TMPDIR/mc" tools/render-pdf.swift -o "$TMPDIR/render-pdf" && "$TMPDIR/render-pdf" file.pdf out-dir

import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers
let doc = CGPDFDocument(URL(fileURLWithPath: CommandLine.arguments[1]) as CFURL)!
for i in 1...doc.numberOfPages {
    let page = doc.page(at: i)!
    let box = page.getBoxRect(.mediaBox)
    let s: CGFloat = 1.6
    let ctx = CGContext(data: nil, width: Int(box.width * s), height: Int(box.height * s), bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.setFillColor(CGColor(gray: 1, alpha: 1)); ctx.fill(CGRect(x: 0, y: 0, width: box.width * s, height: box.height * s))
    ctx.scaleBy(x: s, y: s); ctx.drawPDFPage(page)
    let url = URL(fileURLWithPath: "\(CommandLine.arguments[2])/page\(i).png") as CFURL
    let dest = CGImageDestinationCreateWithURL(url, UTType.png.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, ctx.makeImage()!, nil); CGImageDestinationFinalize(dest)
}
print("pages: \(doc.numberOfPages)")
