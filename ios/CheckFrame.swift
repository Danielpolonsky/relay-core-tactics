import Foundation
import CoreGraphics
import ImageIO

// Sample the garden and the teal Battle button. Reject launch screens,
// uniform status bars, unpainted backgrounds and disconnected retry screens.
guard let source = CGImageSourceCreateWithURL(URL(fileURLWithPath:CommandLine.arguments[1]) as CFURL,nil),
      let image = CGImageSourceCreateImageAtIndex(source,0,nil) else { exit(1) }
let width = 200, height = 400
var pixels = [UInt8](repeating:0,count:width*height*4)
pixels.withUnsafeMutableBytes { buf in
    let ctx = CGContext(data:buf.baseAddress,width:width,height:height,bitsPerComponent:8,
                        bytesPerRow:width*4,space:CGColorSpaceCreateDeviceRGB(),
                        bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.draw(image,in:CGRect(x:0,y:0,width:CGFloat(width),height:CGFloat(height)))
}
func count(_ rows:Range<Int>,_ matches:(Int,Int,Int)->Bool)->Int {
    var n = 0
    for j in rows { for i in 0..<width {
        let index = (j*width+i)*4
        if matches(Int(pixels[index]),Int(pixels[index+1]),Int(pixels[index+2])) { n += 1 }
    }}
    return n
}
let green = count(0..<12) { r,g,b in g > r && g > b+20 }
let sunshine = count(0..<12) { r,g,b in r > 140 && g > 95 && b < 150 }
let battle = count(248..<316) { r,g,b in g > 93 && b > 77 && g > r+40 && b > r+32 }
print("Garden: \(green), light: \(sunshine), teal: \(battle)")
guard green > 250 && sunshine > 15 && battle > 600 else { exit(1) }
