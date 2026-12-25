// Builds the one-page players' rules PDF.
// Usage: swiftc -module-cache-path "$TMPDIR/mc" tools/rules-pdf.swift -o "$TMPDIR/rules-pdf" && "$TMPDIR/rules-pdf" question-sets/<id>.pdf [--set question-sets/<id>.js] [--title "Quiz title"]

import Foundation
import CoreGraphics
import CoreText

let W: CGFloat = 595.28, H: CGFloat = 841.89
let M: CGFloat = 40
let CW: CGFloat = W - 2 * M

func rgb(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat) -> CGColor { CGColor(red: r / 255, green: g / 255, blue: b / 255, alpha: 1) }
let navy = rgb(11, 61, 145), gold = rgb(199, 147, 0), light = rgb(238, 242, 250)
let stripe = rgb(247, 248, 251), ink = rgb(29, 29, 31), grey = rgb(110, 110, 115)
let lineC = rgb(218, 220, 226), white = rgb(255, 255, 255), noteBg = rgb(255, 247, 224), noteInk = rgb(138, 101, 0)
let headSub = rgb(205, 215, 240)

func font(_ name: String, _ size: CGFloat) -> CTFont { CTFontCreateWithName(name as CFString, size, nil) }
let REG = "HelveticaNeue", BOLD = "HelveticaNeue-Bold", HEAVY = "HelveticaNeue-CondensedBlack", ITAL = "HelveticaNeue-Italic"

struct Run { let text: String; let font: CTFont; let color: CGColor }
func R(_ t: String, _ f: String = REG, _ s: CGFloat = 10.5, _ c: CGColor = ink) -> Run { Run(text: t, font: font(f, s), color: c) }

func attr(_ runs: [Run], align: CTTextAlignment = .left, lineMult: CGFloat = 1.15) -> NSAttributedString {
    let s = NSMutableAttributedString()
    for r in runs {
        s.append(NSAttributedString(string: r.text, attributes: [
            NSAttributedString.Key(kCTFontAttributeName as String): r.font,
            NSAttributedString.Key(kCTForegroundColorAttributeName as String): r.color,
        ]))
    }
    var a = align
    var m = lineMult
    let style: CTParagraphStyle = withUnsafePointer(to: &a) { pa in
        withUnsafePointer(to: &m) { pm in
            let settings = [
                CTParagraphStyleSetting(spec: .alignment, valueSize: MemoryLayout<CTTextAlignment>.size, value: pa),
                CTParagraphStyleSetting(spec: .lineHeightMultiple, valueSize: MemoryLayout<CGFloat>.size, value: pm),
            ]
            return CTParagraphStyleCreate(settings, settings.count)
        }
    }
    s.addAttribute(NSAttributedString.Key(kCTParagraphStyleAttributeName as String), value: style, range: NSRange(location: 0, length: s.length))
    return s
}

func measure(_ s: NSAttributedString, _ width: CGFloat) -> CGFloat {
    let fs = CTFramesetterCreateWithAttributedString(s)
    let size = CTFramesetterSuggestFrameSizeWithConstraints(fs, CFRange(location: 0, length: 0), nil, CGSize(width: width, height: .greatestFiniteMagnitude), nil)
    return ceil(size.height)
}

let outPath = CommandLine.arguments[1]

func option(_ name: String) -> String? {
    let a = CommandLine.arguments
    guard let i = a.firstIndex(of: name), i + 1 < a.count else { return nil }
    return a[i + 1]
}
let title = option("--title") ?? "The Christmas Dinner Quiz"

// Categories come from a question set (--set file.js), or the Christmas set by default
struct Category { let name: String; let type: String?; let hasClosest: Bool }
var cats = [
    Category(name: "Name That Tune", type: "music", hasClosest: false),
    Category(name: "Ballpark It", type: "ballpark", hasClosest: false),
    Category(name: "General Trivia", type: nil, hasClosest: true),
    Category(name: "Body & Science Weirdness", type: nil, hasClosest: false),
    Category(name: "Animal Kingdom", type: nil, hasClosest: false),
    Category(name: "Hidden in Plain Sight", type: nil, hasClosest: false),
]
// A set file assigns one JSON object: read from after "] = " to the last }
if let path = option("--set"),
   let raw = try? String(contentsOfFile: path, encoding: .utf8),
   let start = raw.range(of: "] = ")?.upperBound, let close = raw.lastIndex(of: "}"),
   let obj = try? JSONSerialization.jsonObject(with: Data(raw[start...close].utf8)) as? [String: Any],
   let list = obj["categories"] as? [[String: Any]], list.count == 6 {
    cats = list.map { c in
        let qs = c["qs"] as? [[String: Any]] ?? []
        return Category(name: c["name"] as? String ?? "", type: c["type"] as? String, hasClosest: qs.contains { ($0["closest"] as? Bool) == true })
    }
}
let music = cats.first { $0.type == "music" }
// Category name before its rule, without a colon after its own punctuation
func lead(_ name: String) -> String { ["?", ";", ":", "!", "."].contains(name.last.map(String.init) ?? "") ? "\(name) " : "\(name): " }
let ballpark = cats.first { $0.type == "ballpark" }
let closestCats = cats.filter { $0.type != "ballpark" && $0.hasClosest }
let exampleCat = cats.first { $0.type == nil }?.name ?? cats[0].name

var mediaBox = CGRect(x: 0, y: 0, width: W, height: H)
let ctx = CGContext(URL(fileURLWithPath: outPath) as CFURL, mediaBox: &mediaBox, [kCGPDFContextTitle as String: "\(title) – How to Play"] as CFDictionary)!

// Draw text with its top edge at y (measured from the page top)
@discardableResult
func text(_ s: NSAttributedString, _ x: CGFloat, _ y: CGFloat, _ width: CGFloat) -> CGFloat {
    let h = measure(s, width) + 2
    let fs = CTFramesetterCreateWithAttributedString(s)
    let path = CGPath(rect: CGRect(x: x, y: H - y - h, width: width, height: h), transform: nil)
    let frame = CTFramesetterCreateFrame(fs, CFRange(location: 0, length: 0), path, nil)
    ctx.textMatrix = .identity
    CTFrameDraw(frame, ctx)
    return h
}

func textCentered(_ s: NSAttributedString, _ x: CGFloat, _ y: CGFloat, _ width: CGFloat, _ boxH: CGFloat) {
    let h = measure(s, width) + 2
    text(s, x, y + (boxH - h) / 2, width)
}

func rect(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, fill: CGColor? = nil, stroke: CGColor? = nil, radius: CGFloat = 0, lineWidth: CGFloat = 0.8) {
    let r = CGRect(x: x, y: H - y - h, width: w, height: h)
    let path = radius > 0 ? CGPath(roundedRect: r, cornerWidth: radius, cornerHeight: radius, transform: nil) : CGPath(rect: r, transform: nil)
    if let f = fill { ctx.addPath(path); ctx.setFillColor(f); ctx.fillPath() }
    if let s = stroke { ctx.addPath(path); ctx.setStrokeColor(s); ctx.setLineWidth(lineWidth); ctx.strokePath() }
}

func hline(_ x1: CGFloat, _ x2: CGFloat, _ y: CGFloat, _ c: CGColor = lineC, _ w: CGFloat = 0.6) {
    ctx.setStrokeColor(c); ctx.setLineWidth(w)
    ctx.move(to: CGPoint(x: x1, y: H - y)); ctx.addLine(to: CGPoint(x: x2, y: H - y)); ctx.strokePath()
}

// MARK: Players' rules sheet

let pu = rgb(124, 58, 237), puBg = rgb(245, 238, 255)

func heading(_ title: String, _ y: CGFloat, _ color: CGColor = navy) -> CGFloat {
    rect(M, y + 2, 4, 16, fill: color, radius: 1.5)
    return y + text(attr([R(title, BOLD, 14.5, color)]), M + 12, y, CW - 12) + 3
}

func bullets(_ items: [[Run]], _ y0: CGFloat, dot: CGColor = gold) -> CGFloat {
    var y = y0
    for runs in items {
        text(attr([R("•", BOLD, 12, dot)]), M + 12, y - 1, 12)
        y += text(attr(runs, lineMult: 1.18), M + 26, y, CW - 26) + 3
    }
    return y
}

ctx.beginPDFPage(nil)
var y = M - 4
y += text(attr([R(title, BOLD, 27)]), M, y, CW)
y += text(attr([R("How to play", REG, 15, grey)]), M, y, CW) + 8

// Teams
y = heading("Teams", y)
y = bullets([
    [R("We play in "), R("3 teams", BOLD), R(" of 3–4 people. Each team gets paper and a pen.")],
], y) + 6

// Board
y = heading("The board", y)
y += text(attr([R("6 categories, each with 5 questions worth "), R("200, 400, 600, 800 and 1000 points", BOLD), R(".\u{2028}The higher the points, the harder the question.")], lineMult: 1.18), M + 12, y, CW - 12) + 8
let chipGap: CGFloat = 6, chipW = (CW - 12 - chipGap * 2) / 3, chipH: CGFloat = 24
for (i, name) in cats.map({ $0.name }).enumerated() {
    let cx = M + 12 + CGFloat(i % 3) * (chipW + chipGap)
    let cy = y + CGFloat(i / 3) * (chipH + chipGap)
    rect(cx, cy, chipW, chipH, fill: navy, radius: 6)
    // Long names get a smaller font so they stay on one line
    let label = attr([R(name, BOLD, 10.5, white)], align: .center)
    textCentered(measure(label, chipW - 8) > 16 ? attr([R(name, BOLD, 8.5, white)], align: .center) : label, cx + 4, cy, chipW - 8, chipH)
}
y += chipH * 2 + chipGap + 9

// Each turn
y = heading("Each question", y)
y = bullets([
    [R("The team choosing the question names a category and points, e.g. "), R("“\(exampleCat) for 600”", ITAL), R(".")],
    [R("A "), R("30-second timer", BOLD), R(music != nil ? " starts as soon as the question is shown (for songs, once the clip has played).\u{2028}" : " starts as soon as the question is shown.\u{2028}"), R("Every team", BOLD), R(" writes an answer before it runs out.")],
    [R("Every team with the right answer "), R("gets the points", BOLD), R(". A wrong answer "), R("costs a quarter of the points", BOLD), R("\n(−50 on a 200, up to −250 on a 1000). Leaving it blank costs nothing.")],
], y) + 6

// Team choosing the question
y = heading("Team choosing question", y)
y = bullets([
    [R("If the team choosing the question is right, they get a "), R("+100 bonus", BOLD), R(" and choose again.")],
    [R("A team can choose "), R("up to 3 times in a row", BOLD), R(". After 3 right answers in a row, the next team chooses.")],
    [R("If the team choosing the question is wrong or leaves the answer blank, the next team chooses.")],
], y) + 6

// Power-ups
let puTop = y
y += 10
y = heading("Power-ups", y + 0, pu)
y = bullets([
    [R("5 questions on the board hide a power-up. Choose one and your team gets a "), R("second-guess card", BOLD), R(".")],
    [R("To use it, write a "), R("backup answer", BOLD), R(" under your main one and tell the host "), R("before the answer is revealed", BOLD), R(". If your main answer is wrong, the backup counts.")],
    [R(ballpark != nil || !closestCats.isEmpty ? "Each card works once, only one per question, and not on closest-answer questions." : "Each card works once, and only one card can be used per question.")],
], y, dot: pu) + 6
rect(M - 8, puTop, CW + 16, y - puTop, fill: nil, stroke: pu, radius: 8, lineWidth: 1)
y += 14

// Special categories, only the ones this set uses
var special: [[Run]] = []
if let m = music {
    special.append([R(lead(m.name), BOLD), R("you hear a clip of about 2 seconds, played "), R("twice", BOLD), R(". Write the song title.\u{2028}"), R("Bonus:", BOLD), R(" name the artist too for "), R("+50 points", BOLD)])
}
if let b = ballpark {
    special.append([R(lead(b.name), BOLD), R("write your best guess at a number. The closest team gets the points (both, if tied). "), R("No points are lost", BOLD), R(" in this category.")])
}
if !closestCats.isEmpty {
    let rule = ballpark.map { ", with the \($0.name) rules." } ?? ". Ties all score and no points are lost."
    let which = ballpark != nil ? "in some questions in other categories that expect a date" : "in some questions that expect a date"
    special.append([R("Year questions: ", BOLD), R("\(which), the closest date wins\(rule)")])
}
if !special.isEmpty {
    y = heading("Special categories", y)
    y = bullets(special, y) + 6
}

// Winning
y = heading("Winning", y)
y = bullets([
    [R("When all 30 questions have been played, the team with the most points wins.")],
], y)

ctx.endPDFPage()
ctx.closePDF()
print("Wrote \(outPath), content ends at y=\(y) of \(H - M)")
