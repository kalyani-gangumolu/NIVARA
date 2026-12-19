import java.io.*;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import java.util.Base64;

// Read each cell of the supplied 3 x 2 demo sheet into the photo API's JPEG wire format.
class PortraitSheet {
    public static void main(String[] args) throws Exception {
        read(args[0],3,2);
        read(args[1],4,3);
    }
    static void read(String file, int columns, int rows) throws IOException {
        var sheet = ImageIO.read(new File(file));
        int w = sheet.getWidth()/columns, h = sheet.getHeight()/rows;
        for (int n = 0; n < columns*rows; n++) {
            var cell = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
            var g = cell.createGraphics();
            g.drawImage(sheet, -(n%columns)*w, -(n/columns)*h, null);
            g.dispose();
            var bytes = new ByteArrayOutputStream();
            ImageIO.write(cell, "jpg", bytes);
            System.out.println(Base64.getEncoder().encodeToString(bytes.toByteArray()));
        }
    }
}
