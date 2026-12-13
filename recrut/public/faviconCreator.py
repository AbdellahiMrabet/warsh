import base64
from io import BytesIO
from PIL import Image

def image_to_embedded_svg(input_path: str, output_path: str, size: int = 64):
    # Open, convert to RGBA, and resize cleanly
    with Image.open(input_path) as img:
        img = img.convert("RGBA")
        img.thumbnail((size, size), Image.Resampling.LANCZOS)
        
        # Encode resized PNG to base64
        buffer = BytesIO()
        img.save(buffer, format="PNG", optimize=True)
        b64_data = base64.b64encode(buffer.getvalue()).decode("utf-8")
        
        w, h = img.size

    svg_content = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">
  <image href="data:image/png;base64,{b64_data}" width="{w}" height="{h}" />
</svg>'''

    with open(output_path, "w", encoding="utf-8") as f:
        f.write(svg_content)

image_to_embedded_svg("input.png", "favicon.svg", size=64)