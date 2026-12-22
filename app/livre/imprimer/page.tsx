import { ALL_PAGES } from "@/content/book";
import { pageSvg, svgToDataUrl } from "@/lib/art/svg";

export default function PrintPage() {
  return (
    <main className="print-root">
      {ALL_PAGES.map(page => (
        <section key={page.id} className="print-page" style={{ backgroundImage: `url("${svgToDataUrl(pageSvg(page.variant))}")` }}>
          <h1>{page.title}</h1>
          {page.intro && <p>{page.intro}</p>}
          <div className="print-items">
            {(page.items ?? ["Page de souvenirs"]).map((item, i) => (
              <div className="print-answer" key={`${item}-${i}`}><strong>{i + 1}. {item}</strong><span /></div>
            ))}
          </div>
        </section>
      ))}
      <style>{`
        .print-root { background:#eee; }
        .print-page { width:148mm; min-height:210mm; margin:12mm auto; padding:18mm 14mm; background-size:cover; background-position:center; box-shadow:0 4px 20px #0002; }
        .print-page h1 { text-align:center; font-size:24px; }
        .print-page>p { text-align:center; font-size:12px; }
        .print-items { margin-top:8mm; }
        .print-answer { margin-bottom:5mm; break-inside:avoid; }
        .print-answer strong { font-size:11px; }
        .print-answer span { display:block; height:18mm; margin-top:2mm; border-bottom:1px solid #c9821c; }
        @page { size:A5; margin:12mm; }
        @media print {
          .print-root { background:white; }
          .print-page { width:auto; min-height:186mm; margin:0; box-shadow:none; break-after:page; }
        }
      `}</style>
    </main>
  );
}
