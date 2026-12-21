"""Custom speed lettering and Mina's little studio monitor portrait."""
from PIL import Image, ImageDraw, ImageFilter

def headlights():
    """Twin falloff cones. The frame pivots at the car's nose facing up."""
    im = Image.new('RGBA', (80, 72))
    for y in range(72):
        intensity = ((y + 1) / 72) ** 1.55
        width = 4 + (72 - y) * .32
        for x in range(80):
            d = abs(abs(x - 40) - 6 - (72 - y) * .0625) / width
            alpha = max(0, 1 - d * d) * intensity
            if alpha > .018:
                im.putpixel((x, y), (255, 242, 174, int(alpha * 180)))
    return im


def vignette():
    im = Image.new('RGBA', (192, 144))
    for y in range(144):
        for x in range(192):
            edge = ((x - 96) / 96) ** 4 + ((y - 72) / 72) ** 4
            im.putpixel((x, y), (9, 8, 39, min(168, int(edge * 110))))
    return im


# Broad, cut-off corners cast a shadow down and to the left.
TYPE = {
    'G': ['0111110','1100011','1100000','1101111','1100011','1100011','0111110'],
    'E': ['111111','110000','110000','111110','110000','110000','111111'],
    'T': ['111111','111111','001100','001100','001100','001100','001100'],
    'A': ['011110','110011','110011','111111','110011','110011','110011'],
    'W': ['110000011','110000011','110000011','110010011','110111011','111101111','011000110'],
    'Y': ['110011','110011','110011','011110','001100','001100','001100'],
    'H': ['110011','110011','110011','111111','110011','110011','110011'],
}


def logo():
    im = Image.new('RGBA', (230, 64))
    ink = '#090b29'
    draw = ImageDraw.Draw(im)
    for i, c in enumerate(['#ff315b', '#fc7b3b', '#ffcc51']):
        draw.polygon([(76 + i * 7, 2 + i * 3), (211 - i * 19, 2 + i * 3),
                      (199 - i * 19, 3 + i * 3), (73 + i * 7, 3 + i * 3)], c)

    def word(s, sx, sy, dx, dy, palette, steps):
        mask = Image.new('L', im.size, 0)
        d = ImageDraw.Draw(mask)
        for letter in s:
            glyph = TYPE[letter]
            for y, row in enumerate(glyph):
                for x, bit in enumerate(row):
                    if bit == '0':
                        continue
                    for i in range(dy):
                        xx = sx + x * dx + (7 * dy - y * dy - i) // 3
                        yy = sy + y * dy + i
                        d.line((xx, yy, xx + dx - 1, yy), 255)
            sx += (len(glyph[0]) + 0.6) * dx
            sx = int(sx + .5)
        outline = mask.filter(ImageFilter.MaxFilter(5))
        for i in range(steps + 1):
            im.paste(ink, (-(i // 2), i, im.width - i // 2, im.height + i), outline)
        for i in range(steps, 0, -1):
            im.paste('#822347' if i < 4 else '#ec3046', (-(i // 2), i, im.width - i // 2, im.height + i), mask)
        colors = Image.new('RGBA', im.size)
        grad = ImageDraw.Draw(colors)
        for y in range(7 * dy):
            grad.line((0, sy + y, im.width, sy + y), palette[y * len(palette) // (7 * dy)])
        im.paste(colors, (0, 0), mask)

    word('THE', 28, 1, 2, 2, ['#fffff0', '#86fffd', '#2fccff'], 2)
    word('GETAWAY', 8, 18, 4, 5, ['#ffffff', '#fff9e0', '#fff1aa', '#ffda73', '#ffa937',
                                  '#ff8431', '#fff3a0', '#ffc646', '#ff9630', '#ff642d', '#ff3b4e'], 6)
    return im


def portrait():
    """Radio host in profile with a pink bob and studio headphones."""
    im = Image.new('RGBA', (48, 48), '#141734')
    p = ImageDraw.Draw(im)
    for x in range(0, 48, 3):
        h = (x * 7 + x * x) % 17
        p.rectangle((x, 21 - h, x + 1, 21 + h), '#1f4260')
    ink, shadow, rose, pink, light = '#121129', '#461c48', '#ae285b', '#f53d73', '#ff919a'
    skin, cheek, jaw = '#ffb378', '#ea795b', '#a94646'
    cyan, teal, bone = '#6effeb', '#159cba', '#fff9cd'
    p.polygon([(4, 48),(7, 40),(13, 36),(18, 34),(30, 34),(36, 39),(40, 48)], ink)
    p.polygon([(7, 48),(9, 41),(18, 36),(23, 40),(26, 48)], teal)
    p.polygon([(9, 43),(9, 41),(18, 36),(19, 37)], cyan)
    p.polygon([(22, 38),(21, 28),(29, 34),(29, 40),(26, 43)], jaw)
    p.polygon([(25, 36),(30, 35),(29, 40),(26, 43)], skin)
    p.polygon([(10, 36),(7, 20),(10, 12),(17, 7),(30, 6),(39, 13),(38, 21),
               (34, 20),(34, 23),(39, 27),(36, 29),(35, 33),(32, 36),(24, 35),(21, 39)], ink)
    p.polygon([(19, 18),(32, 16),(33, 24),(37, 27),(34, 28),(34, 33),(31, 35),(25, 33),(19, 28)], skin)
    p.polygon([(24, 22),(26, 24),(25, 29),(28, 34),(22, 31),(19, 25)], cheek)
    p.line([(29, 30),(33, 30)], ink)
    p.line([(30, 31),(32, 31)], bone)
    p.line([(26, 21),(30, 20),(32, 21)], jaw)
    p.rectangle((28, 23, 32, 25), bone)
    p.rectangle((30, 23, 31, 25), ink)
    p.line((26, 22, 32, 22), ink)
    p.line((26, 27, 29, 27), pink)
    p.polygon([(7, 33),(8, 17),(11, 10),(19, 5),(27, 5),(37, 10),(41, 18),(36, 15),
               (36, 21),(32, 16),(26, 20),(27, 16),(20, 23),(22, 34),(17, 39),(17, 35),
               (9, 39),(11, 32),(6, 35)], rose)
    p.polygon([(8, 27),(10, 15),(16, 8),(27, 6),(35, 10),(39, 15),(32, 12),
               (28, 16),(29, 12),(19, 22),(16, 17),(10, 24)], pink)
    p.polygon([(19, 9),(24, 7),(32, 9),(25, 10),(22, 13),(23, 10),(17, 13)], light)
    p.line([(9, 29),(11, 23),(11, 28),(14, 25)], pink)
    p.line([(12, 21),(13, 11),(17, 6),(23, 4),(29, 5)], ink, width=4)
    p.line([(12, 21),(13, 11),(17, 6),(23, 4),(29, 5)], cyan)
    p.rounded_rectangle((10, 18, 21, 30), 4, ink)
    p.rounded_rectangle((11, 20, 18, 28), 3, teal)
    p.rounded_rectangle((13, 21, 19, 27), 2, cyan)
    p.rectangle((15, 23, 17, 25), ink)
    p.line([(20, 30),(20, 32),(24, 32),(24, 35)], bone)
    p.line((41, 39, 44, 47), ink, 3)
    p.rounded_rectangle((38, 29, 45, 40), 3, '#57547a', ink)
    for y in range(31, 37, 2):
        p.line((39, y, 44, y), ink)
        p.point((39, y - 1), bone)
    return im
