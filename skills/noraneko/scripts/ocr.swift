import Foundation
import Vision
import AppKit
for p in CommandLine.arguments.dropFirst() { guard let i = NSImage(contentsOfFile: p) else { print("cannot read", p); continue }; var r = CGRect(origin: .zero, size: i.size); guard let c = i.cgImage(forProposedRect: &r, context: nil, hints: nil) else { continue }; let q = VNRecognizeTextRequest(); q.recognitionLevel = .accurate; q.recognitionLanguages = ["ja-JP", "zh-Hant", "en-US"]; try? VNImageRequestHandler(cgImage: c, options: [:]).perform([q]); let t = (q.results ?? []).compactMap { $0.topCandidates(1).first }.map { "\($0.string)(\(String(format: "%.2f", $0.confidence)))" }; print((p as NSString).lastPathComponent, t.isEmpty ? "no text" : t.joined(separator: " | ")) }
