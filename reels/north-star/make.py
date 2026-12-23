import cv2, numpy as np, subprocess, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1350, 24
D = os.path.dirname(os.path.abspath(__file__))
FONT = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
FONT_S = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'

# (start, end, clip, clip_offset)
SHOTS = [(0.0, 5.25, 's1', 0.0, None), (5.25, 8.45, 's2slow', 0.3, None), (8.45, 10.85, 's2slow', 3.5, (1.5, 0.43, 0.36)),
         (10.85, 16.1, 's4', 0.0, None), (16.1, 21.2, 's5', 0.0, None)]
CARD_AT, END = 20.6, 23.6
CAPS = [(0.15, 1.85, 'AI napisze ci maila.'), (1.95, 3.35, 'Zrobi prezentację.'), (3.4, 5.2, 'Nawet zadzwoni za ciebie.'),
        (5.3, 8.4, 'Ale nie zdecyduje,\nco jest dla ciebie ważne.'), (8.5, 10.8, 'Ani dokąd chcesz dojść\nza rok.'),
        (10.95, 15.0, 'W Planline wybierasz jeden cel\ni jedno zadanie na tydzień.'), (15.1, 16.05, 'North Star.'),
        (16.25, 17.5, 'Zrób je najpierw.'), (17.55, 19.6, 'Reszta może poczekać.')]

def load(name):
    cap = cv2.VideoCapture(os.path.join(D, name + '.mp4')); fr = []
    while True:
        ok, f = cap.read()
        if not ok: break
        fr.append(f)
    return fr

clips = {n: load(n) for n in ['s1', 's2slow', 's4', 's5'] if os.path.exists(os.path.join(D, n + '.mp4'))}
app = cv2.imread(os.path.join(D, 'app-app.png'))
card = cv2.imread(os.path.join(D, 'card.png')).astype(np.float32)

def fit(frame, zoom=1.0, cx=None, cy=None):
    """Kadr 4:5 z klatki 3:4, z opcjonalnym zbliżeniem; zwraca obraz i macierz przekształcenia."""
    h, w = frame.shape[:2]
    cw = w / zoom; ch = cw * H / W
    cx = w / 2 if cx is None else cx; cy = h / 2 if cy is None else cy
    x0 = min(max(cx - cw / 2, 0), w - cw); y0 = min(max(cy - ch / 2, 0), h - ch)
    s = W / cw
    M = np.float32([[s, 0, -x0 * s], [0, s, -y0 * s]])
    return cv2.warpAffine(frame, M, (W, H), flags=cv2.INTER_LANCZOS4), M

def green_quad(frame):
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    m = cv2.inRange(hsv, (40, 120, 90), (85, 255, 255))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    c = max(cs, key=cv2.contourArea)
    mask = np.zeros_like(m); cv2.drawContours(mask, [c], -1, 255, -1)
    box = cv2.boxPoints(cv2.minAreaRect(c))
    s = box.sum(1); d = np.diff(box, axis=1).ravel()
    quad = np.float32([box[s.argmin()], box[d.argmin()], box[s.argmax()], box[d.argmax()]])  # tl tr br bl
    return quad, mask

def ease(x): return x * x * (3 - 2 * x)

def shot4(i, n):
    f = clips['s4'][min(i, len(clips['s4']) - 1)]
    quad, mask = green_quad(f)
    c = quad.mean(0); t = ease(min(i / (n - 1), 1.0))
    zoom = 1.25 + 1.45 * t
    out, M = fit(f, zoom, c[0], c[1] + 10)
    q2 = (np.hstack([quad, np.ones((4, 1), np.float32)]) @ M.T).astype(np.float32)
    ah, aw = app.shape[:2]
    P = cv2.getPerspectiveTransform(np.float32([[0, 0], [aw, 0], [aw, ah], [0, ah]]), q2)
    scr = cv2.warpPerspective(app, P, (W, H), flags=cv2.INTER_AREA)
    mk = cv2.warpAffine(cv2.dilate(mask, np.ones((5, 5), np.uint8)), M, (W, H), flags=cv2.INTER_LINEAR)
    mk = cv2.GaussianBlur(mk, (0, 0), 1.2).astype(np.float32)[..., None] / 255
    scr = scr.astype(np.float32) * np.float32([0.93, 0.95, 0.97])  # lekko ciepłe, jak światło w kawiarni
    return (out * (1 - mk) + scr * mk).astype(np.uint8)

_cap = {}
def caption(text):
    if text in _cap: return _cap[text]
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, 62)
    box = d.multiline_textbbox((0, 0), text, font=f, align='center', spacing=14)
    x = (W - (box[2] - box[0])) / 2 - box[0]; y = 1130 - (box[3] - box[1])
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    ds.multiline_text((x, y + 3), text, font=f, fill=(0, 0, 0, 210), align='center', spacing=14, stroke_width=6, stroke_fill=(0, 0, 0, 150))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)))
    d = ImageDraw.Draw(im); d.multiline_text((x, y), text, font=f, fill=(255, 255, 255, 255), align='center', spacing=14)
    a = np.asarray(im).astype(np.float32); _cap[text] = (a[..., [2, 1, 0]], a[..., 3:] / 255)
    return _cap[text]

def label():
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT_S, 25)
    d.text((40, H - 62), 'Obraz i głos wygenerowane przez AI', font=f, fill=(255, 255, 255, 200), stroke_width=2, stroke_fill=(0, 0, 0, 90))
    a = np.asarray(im).astype(np.float32); return a[..., [2, 1, 0]], a[..., 3:] / 255
LAB = label()

def over(base, layer, k=1.0):
    rgb, a = layer; a = a * k
    return base * (1 - a) + rgb * a

out = sys.argv[1]
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                       '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
for n in range(int(END * FPS)):
    t = n / FPS
    a, b, name, off, close = next(s for s in SHOTS if s[0] <= t < s[1] or s is SHOTS[-1])
    t_in = min(t, b - 1 / FPS) - a
    if name == 's4':
        img = shot4(int(t_in * FPS), int((b - a) * FPS))
    else:
        fr = clips[name]; i = min(int((t_in + off) * FPS), len(fr) - 1)
        z = 1.0 + 0.035 * (t_in / (b - a)) if name != 's1' else 1.0
        if close: img, _ = fit(fr[i], close[0] * z, fr[i].shape[1] * close[1], fr[i].shape[0] * close[2])
        else: img, _ = fit(fr[i], z)
    img = img.astype(np.float32)
    for c0, c1, text in CAPS:
        if c0 <= t < c1:
            k = min((t - c0) / 0.12, 1.0, (c1 - t) / 0.1)
            img = over(img, caption(text), max(k, 0))
    img = over(img, LAB)
    if t >= CARD_AT:
        k = ease(min((t - CARD_AT) / 0.6, 1.0)); img = img * (1 - k) + card * k
    if t < 0.35: img = img * (t / 0.35)
    ff.stdin.write(np.clip(img, 0, 255).astype(np.uint8).tobytes())
ff.stdin.close(); ff.wait()
print('ok', out)
