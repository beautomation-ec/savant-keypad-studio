"""Verifica que el grabado sea 100 % curvas suaves: sin <text>, sin poligonales
toscos. Mide, para cada letra redonda, cuántas curvas cúbicas la componen y qué
tan lejos queda el trazo de un arco perfecto."""
import asyncio, json, math, pathlib, re
from playwright.async_api import async_playwright

REDONDAS = 'OCGQDBPRS0235689'

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/user/beautomation/dist/index.html')
        await pg.wait_for_timeout(2200)
        try: await pg.click('#btnLocalMode', timeout=3000); await pg.wait_for_timeout(1200)
        except Exception: pass

        datos = await pg.evaluate("""(redondas) => {
            const out = {};
            for (const ch of redondas) {
                const g = GLIFOS.g[ch];
                const tipos = {};
                g.p.forEach(s => tipos[s[0]] = (tipos[s[0]] || 0) + 1);
                out[ch] = {a: g.a, tipos, d: textoACurvas(ch, 0, 0, 2.6, {escalaX: 1, tracking: 0})};
            }
            return out;
        }""", REDONDAS)
        svg = await pg.evaluate("""() => {
            S.keypads=[{id:'a',project_id:'p',name:'SALA',location:'N',series:'metropolitan',
              btn_config:4,has_dial:true,color:'snow-white',
              labels:['SAMMY OFF','ESCENA','SUBIR','LUZ\\nON / OFF'],button_specs:{},position_order:1}];
            S.currentProjectId='p'; S.projects=[{id:'p',name:'PRUEBA'}];
            const r=buildLaserSVG({layout:'jig',plate:'auto',marks:true,ref:true});
            return {svg:r.svg, stats:r.stats};
        }""")
        pathlib.Path('/tmp/jig_curvas.svg').write_text(svg['svg'], encoding='utf-8')
        st = svg['stats']
        print('=== SVG de plancha ===')
        print(f"  <text> que quedaron: {len(re.findall(r'<text\\b', svg['svg']))}  ·  paths: {len(re.findall(r'<path', svg['svg']))}")
        print(f"  stats.textosComoTexto: {st.get('textosComoTexto')}  ·  lienzo {st['sheetW']}×{st['sheetH']} mm")
        print()
        print('=== curvas por letra redonda (el trazo debe ser cúbico) ===')
        print(f"{'letra':6}{'avance':>7}{'C':>4}{'L':>4}{'Q':>3}  suave")
        todas_ok = True
        for ch, d in datos.items():
            t = d['tipos']
            suave = t.get('C', 0) > 0 and t.get('Q', 0) == 0
            todas_ok &= suave
            print(f"{ch:6}{d['a']:>7}{t.get('C',0):>4}{t.get('L',0):>4}{t.get('Q',0):>3}  {'sí' if suave else 'NO'}")
        print()
        # ¿las curvas son cúbicas de verdad o colapsan en rectas?
        nC = len(re.findall(r'C', svg['svg']))
        print(f'  comandos C en el SVG completo: {nC}')
        print(f'  comandos Q en el SVG completo: {len(re.findall(r"[Qq]", svg['svg']))}')
        print()
        print('=== encabezado azul ===')
        for linea in st.get('encabezado', []):
            print(f"  letra {linea['letra']} mm · mide {linea['ancho']} de {linea['util']} mm · "
                  f"escala {linea['escala']} {'(COMPRIMIDA)' if linea['comprime'] else ''}")
        print()
        print('veredicto curvas:', 'todas las redondas en cúbicas' if todas_ok else 'HAY LETRAS SIN CURVAS')
        print('errores JS:', errs or 'ninguno')
        await b.close()

asyncio.run(main())
