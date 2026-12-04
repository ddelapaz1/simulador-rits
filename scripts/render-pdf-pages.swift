#!/usr/bin/env swift
import Foundation
import PDFKit
import AppKit

func printUsageAndExit() -> Never {
    FileHandle.standardError.write(
        Data("Ús: swift scripts/render-pdf-pages.swift <entrada.pdf> <directori-sortida>\n".utf8)
    )
    exit(1)
}

guard CommandLine.arguments.count == 3 else {
    printUsageAndExit()
}

let inputPath = CommandLine.arguments[1]
let outputDirPath = CommandLine.arguments[2]

let inputURL = URL(fileURLWithPath: inputPath)
let outputDirURL = URL(fileURLWithPath: outputDirPath, isDirectory: true)

guard FileManager.default.fileExists(atPath: inputURL.path) else {
    FileHandle.standardError.write(
        Data("Error: no existeix el fitxer d'entrada '\(inputPath)'.\n".utf8)
    )
    exit(1)
}

guard let pdfDocument = PDFDocument(url: inputURL) else {
    FileHandle.standardError.write(
        Data("Error: no s'ha pogut obrir el PDF '\(inputPath)'.\n".utf8)
    )
    exit(1)
}

let pageCount = pdfDocument.pageCount
guard pageCount > 0 else {
    FileHandle.standardError.write(
        Data("Error: el PDF '\(inputPath)' no té cap pàgina.\n".utf8)
    )
    exit(1)
}

do {
    try FileManager.default.createDirectory(at: outputDirURL, withIntermediateDirectories: true)
} catch {
    FileHandle.standardError.write(
        Data("Error creant el directori '\(outputDirPath)': \(error)\n".utf8)
    )
    exit(1)
}

let scale: CGFloat = 150.0 / 72.0

for pageIndex in 0..<pageCount {
    guard let page = pdfDocument.page(at: pageIndex) else {
        FileHandle.standardError.write(
            Data("Error llegint la pàgina \(pageIndex + 1).\n".utf8)
        )
        exit(1)
    }

    let bounds = page.bounds(for: .mediaBox)
    let pixelWidth = max(1, Int(ceil(bounds.width * scale)))
    let pixelHeight = max(1, Int(ceil(bounds.height * scale)))

    guard let bitmapRep = NSBitmapImageRep(
        bitmapDataPlanes: nil,
        pixelsWide: pixelWidth,
        pixelsHigh: pixelHeight,
        bitsPerSample: 8,
        samplesPerPixel: 4,
        hasAlpha: true,
        isPlanar: false,
        colorSpaceName: .deviceRGB,
        bytesPerRow: 0,
        bitsPerPixel: 0
    ) else {
        FileHandle.standardError.write(
            Data("Error creant buffer bitmap per a la pàgina \(pageIndex + 1).\n".utf8)
        )
        exit(1)
    }

    guard let graphicsContext = NSGraphicsContext(bitmapImageRep: bitmapRep) else {
        FileHandle.standardError.write(
            Data("Error creant context gràfic per a la pàgina \(pageIndex + 1).\n".utf8)
        )
        exit(1)
    }

    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = graphicsContext

    let cgContext = graphicsContext.cgContext
    cgContext.setFillColor(NSColor.white.cgColor)
    cgContext.fill(CGRect(x: 0, y: 0, width: CGFloat(pixelWidth), height: CGFloat(pixelHeight)))

    cgContext.saveGState()
    cgContext.scaleBy(x: scale, y: scale)
    cgContext.translateBy(x: -bounds.origin.x, y: -bounds.origin.y)
    page.draw(with: .mediaBox, to: cgContext)
    cgContext.restoreGState()

    NSGraphicsContext.restoreGraphicsState()

    guard let pngData = bitmapRep.representation(using: .png, properties: [:]) else {
        FileHandle.standardError.write(
            Data("Error codificant PNG per a la pàgina \(pageIndex + 1).\n".utf8)
        )
        exit(1)
    }

    let fileName = String(format: "page-%02d.png", pageIndex + 1)
    let destURL = outputDirURL.appendingPathComponent(fileName)
    do {
        try pngData.write(to: destURL)
    } catch {
        FileHandle.standardError.write(
            Data("Error escrivint '\(destURL.path)': \(error)\n".utf8)
        )
        exit(1)
    }
}

print("Renderitzades \(pageCount) pàgines PNG (150 DPI) a \(outputDirURL.path)")
