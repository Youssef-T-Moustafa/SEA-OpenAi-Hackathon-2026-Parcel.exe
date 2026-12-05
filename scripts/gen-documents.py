#!/usr/bin/env python3
"""Generate SYNTHETIC shipper paperwork (commercial invoice, packing list, shipping label) for every
sample in data/samples.json → public/samples/<ID>/*.png, and record the file list in samples.json.

Every page carries a "SYNTHETIC SAMPLE – NOT A REAL DOCUMENT" watermark. All parties are fictional.
Usage: python3 scripts/gen-documents.py
"""
import json
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "samples")
SAMPLES = os.path.join(ROOT, "data", "samples.json")

W, H = 1240, 1754  # A4 @150dpi
LW, LH = 1200, 800  # 6x4 label

def font(size, bold=False, mono=False):
    cands = (
        ["/System/Library/Fonts/Menlo.ttc", "/System/Library/Fonts/Courier.ttc"]
        if mono
        else ["/System/Library/Fonts/Helvetica.ttc", "/System/Library/Fonts/HelveticaNeue.ttc", "/Library/Fonts/Arial.ttf"]
    )
    for c in cands:
        if os.path.exists(c):
            try:
                return ImageFont.truetype(c, size, index=1 if (bold and c.endswith(".ttc") and not mono) else 0)
            except Exception:
                continue
    return ImageFont.load_default()

COUNTRY = {"CN": "China", "VN": "Viet Nam", "US": "United States", "KR": "Republic of Korea", "ET": "Ethiopia",
           "JP": "Japan", "SG": "Singapore", "IN": "India", "MY": "Malaysia"}

# Fictional shippers per origin (clearly marked sample entities).
SHIPPERS = {
    "CN": ("Lumen Harbor Trading Co. (Sample)", "88 Example Industrial Rd, Bao'an, Shenzhen 518000, China"),
    "VN": ("Song Mai Garments JSC (Sample)", "12 Demo Street, Thu Duc, Ho Chi Minh City, Viet Nam"),
    "US": ("Northfield Wellness LLC (Sample)", "400 Placeholder Ave, Suite 2, Portland, OR 97201, USA"),
    "KR": ("Haneul Beauty Lab Co. (Sample)", "21 Sample-ro, Gangnam-gu, Seoul 06000, Korea"),
    "ET": ("Sidama Highlands Roasters PLC (Sample)", "Bole Sub-city, Example Road, Addis Ababa, Ethiopia"),
    "JP": ("Kiln & Clay Studio K.K. (Sample)", "3-4-5 Demo-cho, Seto, Aichi 489-0000, Japan"),
    "SG": ("Meridian Advisory Pte Ltd (Sample)", "1 Example Quay, #10-01, Singapore 049000"),
    "IN": ("Ganga Pharma Exports (Sample)", "Plot 7, Demo MIDC, Andheri East, Mumbai 400093, India"),
}
CONSIGNEE = ("KL Demo Retail Sdn Bhd (Sample)", "Lot 5, Jalan Contoh 1, 50450 Kuala Lumpur, Malaysia")

# Per-sample paperwork: what the shipper actually wrote. `hs` is the shipper-declared code (may be wrong/missing).
DOCS = {
    "S1":  dict(lines=[("Gift", "", 1, "box", 120.00)], label="Gift", reason="Gift", dims="20x15x8 cm"),
    "S2":  dict(lines=[("Spare parts", "", 1, "lot", 860.00)], label="Spare parts", reason="Sale", dims="40x30x25 cm"),
    "S3":  dict(lines=[("Men's T-shirts, 100% cotton, knitted, crew neck, assorted sizes", "6109.10", 20, "pcs", 7.00)], label="Cotton T-shirts", reason="Sale", dims="45x35x15 cm"),
    "S4":  dict(lines=[("Power bank 20000mAh, USB-C", "8504.40", 1, "pc", 35.00)], label="Power bank", reason="Sale", dims="18x10x5 cm"),
    "S5":  dict(lines=[("Vitamin C gummies, 120 pcs per bottle", "2106.90", 1, "bottle", 45.00)], label="Vitamin gummies", reason="Sale", dims="15x10x10 cm"),
    "S6":  dict(lines=[("Korean skincare serum 30ml, glass dropper bottle", "3304.99", 12, "pcs", 25.00)], label="Skincare serum", reason="Sale", dims="30x20x12 cm"),
    "S7":  dict(lines=[("Roasted coffee beans, Arabica, 1kg bag, not decaffeinated", "0901.21", 10, "kg", 12.00)], label="Roasted coffee", reason="Sale", dims="40x30x20 cm"),
    "S8":  dict(lines=[("Laptop 14 inch", "8471.30", 1, "pc", 20.00)], label="Laptop", reason="Sale", dims="40x30x8 cm"),
    "S9":  dict(lines=[("Leather handbag with luxury-brand logo", "4202.21", 1, "pc", 40.00)], label="Handbag", reason="Sale", dims="40x30x18 cm"),
    "S10": dict(lines=[("Running shoes, textile upper, rubber sole", "6404.11", 2, "pairs", 80.00)], label="Running shoes", reason="Sale", dims="35x25x25 cm"),
    "S11": dict(lines=[("Ceramic mug set", "", 6, "pcs", 10.00)], label="Ceramic mugs", reason="Sale", dims="30x25x20 cm"),
    "S12": dict(lines=None, label="Documents", reason="Documents", dims="40x30x20 cm"),  # courier docs only, no invoice
    "S13": dict(lines=[("Prescription medicines", "", 1, "box", 90.00)], label="Medicines", reason="Personal use", dims="20x15x10 cm"),
}

INK = (28, 30, 36)
GREY = (110, 112, 120)
RULE = (190, 192, 198)


def watermark(img):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    f = font(int(img.size[0] / 16), bold=True)
    text = "SYNTHETIC SAMPLE – NOT A REAL DOCUMENT"
    tw = d.textlength(text, font=f)
    tile = Image.new("RGBA", (int(tw) + 40, int(img.size[0] / 12)), (0, 0, 0, 0))
    ImageDraw.Draw(tile).text((20, 0), text, font=f, fill=(200, 40, 40, 38))
    tile = tile.rotate(28, expand=True)
    for y in range(-200, img.size[1], int(img.size[1] / 3)):
        layer.alpha_composite(tile, (int((img.size[0] - tile.size[0]) / 2), y))
    out = Image.alpha_composite(img.convert("RGBA"), layer)
    d2 = ImageDraw.Draw(out)
    d2.text((40, img.size[1] - 34), "Parcel.exe demo material · synthetic data · fictional parties", font=font(18), fill=GREY)
    return out.convert("RGB")


def header(d, title, ref, date, awb=None):
    d.text((70, 60), title, font=font(46, bold=True), fill=INK)
    d.text((W - 420, 50), f"No. {ref}", font=font(22, mono=True), fill=INK)
    d.text((W - 420, 80), f"Date: {date}", font=font(22, mono=True), fill=INK)
    if awb:
        d.text((W - 420, 110), f"AWB: {fmt_awb(awb)}", font=font(22, mono=True), fill=INK)
    d.line((70, 140, W - 70, 140), fill=INK, width=3)


def party_block(d, x, y, label, name, addr):
    d.text((x, y), label, font=font(18, bold=True), fill=GREY)
    d.text((x, y + 28), name, font=font(24, bold=True), fill=INK)
    yy = y + 62
    for part in wrap(addr, 44):
        d.text((x, yy), part, font=font(21), fill=INK)
        yy += 28
    return yy


def wrap(text, n):
    words, lines, cur = text.split(), [], ""
    for w in words:
        if len(cur) + len(w) + 1 > n:
            lines.append(cur)
            cur = w
        else:
            cur = (cur + " " + w).strip()
    if cur:
        lines.append(cur)
    return lines


def invoice(s, spec, ref, date):
    img = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(img)
    header(d, "COMMERCIAL INVOICE", ref, date, s.get("awb"))
    o = s["input"]["originCountry"]
    shipper = SHIPPERS[o]
    party_block(d, 70, 170, "SHIPPER / EXPORTER", *shipper)
    party_block(d, 650, 170, "CONSIGNEE / IMPORTER", *CONSIGNEE)
    y = 360
    meta = [("Country of origin", COUNTRY.get(o, o)), ("Destination", "Malaysia"), ("Incoterms", "DAP Kuala Lumpur"),
            ("Reason for export", spec["reason"]), ("Currency", s["input"].get("currency", "USD"))]
    for i, (k, v) in enumerate(meta):
        x = 70 + (i % 3) * 370
        yy = y + (i // 3) * 64
        d.text((x, yy), k.upper(), font=font(16, bold=True), fill=GREY)
        d.text((x, yy + 24), v, font=font(22), fill=INK)
    y = 520
    cols = [(70, "Description of goods"), (640, "HS code"), (790, "Qty"), (880, "Unit"), (960, "Unit value"), (1070, "Total")]
    d.rectangle((70, y, W - 70, y + 44), fill=(238, 239, 242))
    for x, c in cols:
        d.text((x + 8, y + 10), c, font=font(19, bold=True), fill=INK)
    y += 56
    total = 0.0
    for desc, hs, qty, unit, uv in spec["lines"]:
        lt = qty * uv
        total += lt
        rows = wrap(desc, 40)
        for j, r in enumerate(rows):
            d.text((78, y + j * 28), r, font=font(21), fill=INK)
        d.text((648, y), hs or "—", font=font(21, mono=True), fill=INK)
        d.text((798, y), str(qty), font=font(21, mono=True), fill=INK)
        d.text((888, y), unit, font=font(21), fill=INK)
        d.text((968, y), f"{uv:,.2f}", font=font(21, mono=True), fill=INK)
        d.text((1078, y), f"{lt:,.2f}", font=font(21, mono=True), fill=INK)
        y += max(1, len(rows)) * 28 + 24
        d.line((70, y - 10, W - 70, y - 10), fill=RULE, width=1)
    y += 20
    d.text((880, y), "TOTAL", font=font(24, bold=True), fill=INK)
    d.text((1040, y), f"{s['input'].get('currency','USD')} {total:,.2f}", font=font(24, bold=True, mono=True), fill=INK)
    y += 80
    d.text((70, y), f"Gross weight: {s['input'].get('weightKg', 0)} kg   ·   Packages: 1   ·   Dimensions: {spec['dims']}", font=font(21), fill=INK)
    y += 120
    d.text((70, y), "I declare that the information on this invoice is true and correct.", font=font(20), fill=INK)
    d.line((70, y + 110, 470, y + 110), fill=INK, width=2)
    d.text((70, y + 120), "Authorised signature (sample)", font=font(18), fill=GREY)
    return watermark(img)


def packing_list(s, spec, ref, date):
    img = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(img)
    header(d, "PACKING LIST", ref, date, s.get("awb"))
    o = s["input"]["originCountry"]
    party_block(d, 70, 170, "SHIPPER", *SHIPPERS[o])
    party_block(d, 650, 170, "CONSIGNEE", *CONSIGNEE)
    y = 400
    cols = [(70, "Pkg"), (170, "Contents"), (760, "Qty"), (880, "Net kg"), (1010, "Gross kg")]
    d.rectangle((70, y, W - 70, y + 44), fill=(238, 239, 242))
    for x, c in cols:
        d.text((x + 8, y + 10), c, font=font(19, bold=True), fill=INK)
    y += 60
    gross = s["input"].get("weightKg", 0)
    lines = spec["lines"] or [(spec["label"], "", 1, "env", 0)]
    for desc, _hs, qty, unit, _uv in lines:
        d.text((78, y), "1/1", font=font(21, mono=True), fill=INK)
        for j, r in enumerate(wrap(desc, 44)):
            d.text((178, y + j * 28), r, font=font(21), fill=INK)
        d.text((768, y), f"{qty} {unit}", font=font(21), fill=INK)
        d.text((888, y), f"{gross * 0.9:.2f}", font=font(21, mono=True), fill=INK)
        d.text((1018, y), f"{gross:.2f}", font=font(21, mono=True), fill=INK)
        y += 80
    d.text((70, y + 40), f"Total packages: 1   ·   Total gross weight: {gross:.2f} kg   ·   Dimensions: {spec['dims']}", font=font(21), fill=INK)
    return watermark(img)


def awb_for(i):
    base = 4417302150 + i * 7_391_237
    return f"{base % 10_000_000_000:010d}"


def fmt_awb(a):
    return f"{a[0:2]} {a[2:6]} {a[6:10]}"


def label(s, spec, ref, date):
    img = Image.new("RGB", (LW, LH), "white")
    d = ImageDraw.Draw(img)
    d.rectangle((10, 10, LW - 10, LH - 10), outline=INK, width=4)
    d.text((40, 30), "EXPRESS PARCEL · SAMPLE CARRIER", font=font(30, bold=True), fill=INK)
    d.text((LW - 330, 36), f"AWB {fmt_awb(ref)}", font=font(26, mono=True), fill=INK)
    d.line((10, 90, LW - 10, 90), fill=INK, width=3)
    o = s["input"]["originCountry"]
    party_block(d, 40, 110, "FROM", *SHIPPERS[o])
    party_block(d, 620, 110, "TO", *CONSIGNEE)
    d.line((10, 330, LW - 10, 330), fill=INK, width=3)
    cur = s["input"].get("currency", "USD")
    val = s["input"].get("declaredValue", 0)
    fields = [("CONTENTS", spec["label"]), ("WEIGHT", f"{s['input'].get('weightKg', 0)} kg"), ("DECLARED VALUE", f"{cur} {val:,.2f}"),
              ("ORIGIN", COUNTRY.get(o, o)), ("PIECES", "1"), ("DATE", date)]
    for i, (k, v) in enumerate(fields):
        x = 40 + (i % 3) * 380
        y = 350 + (i // 3) * 100
        d.text((x, y), k, font=font(18, bold=True), fill=GREY)
        size = 32  # shrink long values (e.g. "Power bank (Li-ion, UN3480)") so they don't run into the next column
        while size > 18 and d.textlength(v, font=font(size, bold=True)) > 360:
            size -= 1
        d.text((x, y + 28 + (32 - size) // 2), v, font=font(size, bold=True), fill=INK)
    # fake barcode
    x = 40
    import random
    rnd = random.Random(ref)
    while x < LW - 60:
        w = rnd.choice([3, 3, 5, 7])
        d.rectangle((x, 600, x + w, 740), fill=INK)
        x += w + rnd.choice([3, 4, 6])
    return watermark(img)


# Corrected bundles the shipper re-submits after being contacted (demo of "documents in → re-screen").
CORRECTED = {
    "S1": dict(lines=[("Bluetooth wireless earbuds with charging case, plastic housing, brand SoundPeak model X2, new", "8518.30", 2, "pairs", 60.00)], label="Bluetooth earbuds", reason="Gift", dims="20x15x8 cm", dg=False),
    "S4": dict(lines=[("Lithium-ion power bank 20000mAh / 74 Wh, USB-C, rechargeable, brand LumenCell model PB20, new", "8507.60", 1, "pc", 35.00)], label="Power bank (Li-ion, UN3480)", reason="Sale", dims="18x10x5 cm", dg=True),
    "S2": dict(lines=[("Ceramic disc brake pads for passenger cars, 5 front-axle sets (20 pads), brand StopRite model CB-220, new", "8708.30", 20, "pcs", 43.00)], label="Car brake pads", reason="Sale", dims="40x30x25 cm", dg=False),
    "S6": dict(lines=[("Facial serum 30ml, glass dropper bottle, niacinamide skincare, brand Haneul Glow, cosmetic notification NOT26-0012345K", "3304.99", 12, "pcs", 25.00)], label="Skincare serum", reason="Sale", dims="30x20x12 cm", dg=False,
               permit=("COSMETIC NOTIFICATION", [("Notification no.", "NOT26-0012345K"), ("Product", "Haneul Glow Niacinamide Facial Serum 30ml"), ("Notification holder", "KL Demo Retail Sdn Bhd (Sample)"), ("Valid until", "2028-12-31"), ("Authority", "Cosmetic notification authority (sample)")])),
    "S11": dict(lines=[("Stoneware coffee mugs, glazed, 350ml, set of 6 (not porcelain or bone china)", "6912.00", 6, "pcs", 10.00)], label="Stoneware mugs", reason="Sale", dims="30x25x20 cm", dg=False),
    "S13": dict(lines=[("Metformin hydrochloride 500mg tablets, 3 boxes x 60 tablets, prescription medicine for personal use", "3004.90", 3, "boxes", 30.00)], label="Prescription medicine", reason="Personal use", dims="20x15x10 cm", dg=False,
                permit=("IMPORT PERMIT · MEDICINE FOR PERSONAL USE", [("Permit no.", "IMP-MED-26-004417"), ("Product", "Metformin HCl 500mg tablets"), ("Quantity", "3 boxes x 60 tablets"), ("Prescription ref.", "RX-77812 (attached)"), ("Valid until", "2027-06-30"), ("Authority", "Pharmaceutical import authority (sample)")])),
}


def permit_doc(s, ref, date, title, rows):
    img = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(img)
    header(d, "CERTIFICATE / PERMIT", ref, date, s.get("awb"))
    d.text((70, 150), title, font=font(26, bold=True), fill=INK)
    y = 230
    for k, v in rows:
        d.text((70, y), k.upper(), font=font(17, bold=True), fill=GREY)
        d.text((480, y - 2), v, font=font(23, mono=True), fill=INK)
        y += 56
    d.rectangle((70, y + 40, 420, y + 200), outline=GREY, width=2)
    d.text((95, y + 105), "OFFICIAL STAMP (sample)", font=font(18), fill=GREY)
    return watermark(img)


def dg_declaration(s, ref, date):
    img = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(img)
    header(d, "SHIPPER'S DECLARATION", ref, date, s.get("awb"))
    d.text((70, 150), "FOR DANGEROUS GOODS (lithium batteries)", font=font(26, bold=True), fill=INK)
    o = s["input"]["originCountry"]
    party_block(d, 70, 210, "SHIPPER", *SHIPPERS[o])
    party_block(d, 650, 210, "CONSIGNEE", *CONSIGNEE)
    y = 420
    rows = [
        ("UN number", "UN3480"),
        ("Proper shipping name", "Lithium ion batteries"),
        ("Class / division", "9"),
        ("Packing instruction", "PI 965"),
        ("Quantity and type of packing", "1 fibreboard box × 1 battery"),
        ("Watt-hour rating", "74 Wh per battery"),
        ("State of charge", "≤ 30%"),
        ("Aircraft", "Cargo aircraft only"),
    ]
    for k, v in rows:
        d.text((70, y), k.upper(), font=font(17, bold=True), fill=GREY)
        d.text((480, y - 2), v, font=font(23, mono=True), fill=INK)
        y += 54
    y += 30
    d.text((70, y), "I hereby declare that the contents of this consignment are fully and accurately described above", font=font(19), fill=INK)
    d.text((70, y + 28), "by the proper shipping name, and are classified, packaged, marked and labelled per applicable regulations.", font=font(19), fill=INK)
    d.line((70, y + 150, 470, y + 150), fill=INK, width=2)
    d.text((70, y + 160), "Name / signature of shipper (sample)", font=font(18), fill=GREY)
    return watermark(img)


def main():
    samples = json.load(open(SAMPLES))
    for i, s in enumerate(samples):
        sid = s["id"]
        spec = DOCS[sid]
        folder = os.path.join(OUT, sid)
        os.makedirs(folder, exist_ok=True)
        ref = f"PX-26-{1200 + i * 7:05d}"
        date = "2026-12-04"
        awb = awb_for(i)
        s["awb"] = awb
        docs = []
        if spec["lines"]:
            invoice(s, spec, ref, date).save(os.path.join(folder, "commercial-invoice.png"), optimize=True)
            docs.append({"kind": "commercial_invoice", "path": f"/samples/{sid}/commercial-invoice.png"})
            packing_list(s, spec, ref, date).save(os.path.join(folder, "packing-list.png"), optimize=True)
            docs.append({"kind": "packing_list", "path": f"/samples/{sid}/packing-list.png"})
        label(s, spec, awb, date).save(os.path.join(folder, "shipping-label.png"), optimize=True)
        docs.append({"kind": "shipping_label", "path": f"/samples/{sid}/shipping-label.png"})
        photo = os.path.join(folder, "product-photo.jpg")
        if os.path.exists(photo):
            docs.append({"kind": "product_photo", "path": f"/samples/{sid}/product-photo.jpg"})
        s["documents"] = docs
        print(sid, [d["kind"] for d in docs])
    for s in samples:
        spec = CORRECTED.get(s["id"])
        if not spec:
            s.pop("correctedDocuments", None)
            continue
        folder = os.path.join(OUT, s["id"], "corrected")
        os.makedirs(folder, exist_ok=True)
        i = samples.index(s)
        ref = f"PX-26-{1200 + i * 7:05d}-R1"
        date = "2026-12-05"
        cs = dict(s, input=dict(s["input"], declaredValue=sum(q * uv for _, _, q, _, uv in spec["lines"])))
        cdocs = []
        invoice(cs, spec, ref, date).save(os.path.join(folder, "commercial-invoice.png"), optimize=True)
        cdocs.append({"kind": "commercial_invoice", "path": f"/samples/{s['id']}/corrected/commercial-invoice.png"})
        label(cs, spec, s["awb"], date).save(os.path.join(folder, "shipping-label.png"), optimize=True)
        cdocs.append({"kind": "shipping_label", "path": f"/samples/{s['id']}/corrected/shipping-label.png"})
        if spec.get("permit"):
            title, rows = spec["permit"]
            permit_doc(cs, ref, date, title, rows).save(os.path.join(folder, "permit-or-certificate.png"), optimize=True)
            cdocs.append({"kind": "permit_or_certificate", "path": f"/samples/{s['id']}/corrected/permit-or-certificate.png"})
        if spec["dg"]:
            dg_declaration(cs, ref, date).save(os.path.join(folder, "dangerous-goods-declaration.png"), optimize=True)
            cdocs.append({"kind": "dangerous_goods_declaration", "path": f"/samples/{s['id']}/corrected/dangerous-goods-declaration.png"})
        s["correctedDocuments"] = cdocs
        print(s["id"], "corrected:", [d["kind"] for d in cdocs])
    with open(SAMPLES, "w") as f:
        f.write("[\n" + ",\n".join("  " + json.dumps(s, ensure_ascii=False) for s in samples) + "\n]\n")


if __name__ == "__main__":
    main()
