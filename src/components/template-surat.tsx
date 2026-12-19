"use client";
import { useMemo, useState } from "react";
import { Kartu } from "@/components/ui";
import { tanggal } from "@/lib/format";
import {
  TEMPLATE_SURAT, KOP_SURAT, LAMBANG, PEJABAT, isiPlaceholder, judulSurat,
  type TemplateSurat,
} from "@/lib/template-surat";

export interface PayloadTemplate {
  templateId: string;
  jenisSurat: string;
  kodeKlasifikasi: string;
  perihal: string;
  nikPemohon: string;
  nilai: Record<string, string>;
  penandatangan: { jabatan: string; nama: string };
  tanggalSurat: string;
}

/** Nilai siap tampil: field tanggal diformat Indonesia. */
function nilaiTampil(t: TemplateSurat, nilai: Record<string, string>) {
  const out = { ...nilai };
  for (const fld of t.fields) {
    if (fld.tipe === "tanggal" && out[fld.kunci]) {
      const d = new Date(out[fld.kunci]);
      if (!Number.isNaN(d.getTime())) out[fld.kunci] = tanggal(d);
    }
  }
  return out;
}

/** Lembar surat bersih format resmi, siap cetak (print-area). */
export function PreviewSurat({
  template, nilai, nomorSurat, penandatangan, tanggalSurat,
}: {
  template: TemplateSurat;
  nilai: Record<string, string>;
  nomorSurat?: string | null;
  penandatangan: { jabatan: string; nama: string };
  tanggalSurat: string;
}) {
  const v = nilaiTampil(template, nilai);
  const tgl = tanggalSurat ? tanggal(new Date(tanggalSurat)) : tanggal(new Date());
  return (
    <div className="card print-area !p-8 sm:!p-10">
      <div className="flex items-center gap-3 border-b-4 border-double border-slate-800 pb-3 sm:gap-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LAMBANG.garuda} alt="Lambang Garuda Pancasila" className="h-16 w-auto shrink-0 object-contain [print-color-adjust:exact] sm:h-20" />
        <div className="min-w-0 flex-1 text-center">
          <p className="text-sm font-semibold tracking-wide uppercase">{KOP_SURAT.pemerintah}</p>
          <p className="text-sm uppercase">{KOP_SURAT.kecamatan}</p>
          <p className="text-xl font-extrabold uppercase">{KOP_SURAT.desa}</p>
          <p className="text-xs text-slate-600">Alamat: {KOP_SURAT.alamat}</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LAMBANG.bentengPancasila} alt="Lambang Benteng Pancasila Kabupaten Subang" className="h-16 w-auto shrink-0 object-contain [print-color-adjust:exact] sm:h-20" />
      </div>
      <h2 className="mt-6 text-center font-extrabold underline">{judulSurat(template, nilai).toUpperCase()}</h2>
      <p className="text-center text-sm">
        Nomor: {nomorSurat ?? `${template.kodeKlasifikasi} / ……… / PEM / ${new Date().getFullYear()}`}
      </p>
      <div className="mx-auto mt-6 max-w-2xl space-y-3 text-sm leading-relaxed">
        {template.blok.map((blok, i) => {
          if (blok.tipe === "paragraf") {
            return isiPlaceholder(blok.teks, v).split(/\n\s*\n/).map((p, j) => (
              <p key={`${i}-${j}`} className={p === "TENTANG" || p === "MEMERINTAHKAN" ? "text-center font-bold" : "text-justify"}>{p}</p>
            ));
          }
          if (blok.tipe === "tabel") {
            return (
              <table key={i} className="ml-2 sm:ml-6"><tbody>
                {blok.baris.map(([label, isi]) => (
                  <tr key={label}><td className="pr-4 align-top whitespace-nowrap">{isiPlaceholder(label, v)}</td><td className="align-top">: {isiPlaceholder(isi, v)}</td></tr>
                ))}
              </tbody></table>
            );
          }
          if (blok.tipe === "daftar") {
            const item = (nilai[blok.field] ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
            const tampil = item.length ? item : ["……………………", "……………………"];
            return (
              <ol key={i} className={`ml-8 space-y-1 ${blok.gaya === "huruf" ? "list-[lower-alpha]" : "list-decimal"}`}>
                {tampil.map((s, j) => <li key={j}>{s}</li>)}
              </ol>
            );
          }
          const baris = (nilai[blok.field] ?? "").split("\n").map((s) => s.trim()).filter(Boolean)
            .map((s) => s.split("|").map((x) => x.trim()));
          const tampil = baris.length ? baris : [["……………………", "……………………"]];
          return (
            <table key={i} className="w-full border-collapse text-sm">
              <thead><tr>{["No", ...blok.kolom].map((k) => <th key={k} className="border border-slate-400 px-2 py-1 text-left">{k}</th>)}</tr></thead>
              <tbody>
                {tampil.map((r, j) => (
                  <tr key={j}>
                    <td className="border border-slate-400 px-2 py-1">{j + 1}.</td>
                    {blok.kolom.map((_, c) => <td key={c} className="border border-slate-400 px-2 py-1">{r[c] ?? ""}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          );
        })}
      </div>
      <div className="mx-auto mt-10 flex max-w-2xl justify-end text-sm">
        <div className="text-left">
          <p>Kasomalang Kulon, {tgl}</p>
          <p className="mt-1">{penandatangan.jabatan} Kasomalang Kulon</p>
          {/* Lambang penandatangan: Garuda untuk Kepala Desa, Benteng Pancasila untuk Sekretaris Desa. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={penandatangan.jabatan === "Sekretaris Desa" ? LAMBANG.bentengPancasila : LAMBANG.garuda}
            alt={penandatangan.jabatan === "Sekretaris Desa" ? "Lambang Benteng Pancasila Kabupaten Subang" : "Lambang Garuda Pancasila"}
            className="mt-3 h-20 w-auto object-contain [print-color-adjust:exact]"
          />
          <p className="mt-3 font-bold underline">{penandatangan.nama || "( ______________________ )"}</p>
          <p className="text-xs text-slate-500">Tanda tangan basah &amp; stempel</p>
        </div>
      </div>
    </div>
  );
}

/** Katalog template -> form field -> preview -> terbitkan (callback ke parent). */
export function FormTemplateSurat({ onTerbitkan }: { onTerbitkan: (p: PayloadTemplate) => Promise<void> }) {
  const [template, setTemplate] = useState<TemplateSurat | null>(null);
  const [nilai, setNilai] = useState<Record<string, string>>({});
  const [jabatan, setJabatan] = useState("Kepala Desa");
  const [namaPejabat, setNamaPejabat] = useState(PEJABAT.kepalaDesa);
  const [tanggalSurat, setTanggalSurat] = useState(() => new Date().toISOString().slice(0, 10));
  const [mengirim, setMengirim] = useState(false);
  const [galat, setGalat] = useState("");

  const kategori = useMemo(() => [...new Set(TEMPLATE_SURAT.map((t) => t.kategori))], []);

  function pilih(t: TemplateSurat) {
    setTemplate(t);
    setNilai({});
    setGalat("");
    setJabatan(t.penandatangan);
    setNamaPejabat(t.penandatangan === "Kepala Desa" ? PEJABAT.kepalaDesa : PEJABAT.sekretarisDesa);
  }

  async function terbitkan() {
    if (!template) return;
    const kurang = template.fields.filter((fld) => fld.wajib && !(nilai[fld.kunci] ?? "").trim());
    if (kurang.length) { setGalat(`Field wajib belum diisi: ${kurang.map((k) => k.label).join(", ")}.`); return; }
    setMengirim(true); setGalat("");
    try {
      await onTerbitkan({
        templateId: template.id,
        jenisSurat: judulSurat(template, nilai),
        kodeKlasifikasi: template.kodeKlasifikasi,
        perihal: `${judulSurat(template, nilai)}${nilai.nama ? ` a.n. ${nilai.nama}` : nilai.namaLembaga ? ` ${nilai.namaLembaga}` : nilai.namaAlmarhum ? ` a.n. ${nilai.namaAlmarhum}` : ""}`,
        nikPemohon: /^\d{16}$/.test(nilai.nik ?? "") ? nilai.nik : "",
        nilai,
        penandatangan: { jabatan, nama: namaPejabat },
        tanggalSurat,
      });
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal menerbitkan surat.");
    } finally { setMengirim(false); }
  }

  if (!template) {
    return (
      <div className="no-print space-y-6">
        {kategori.map((kat) => (
          <section key={kat}>
            <h2 className="mb-3 font-extrabold text-emerald-950">{kat}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {TEMPLATE_SURAT.filter((t) => t.kategori === kat).map((t) => (
                <button key={t.id} onClick={() => pilih(t)} className="card text-left transition hover:ring-2 hover:ring-teal-500">
                  <span className="text-2xl" aria-hidden>{t.ikon}</span>
                  <span className="mt-2 block font-bold text-emerald-950">{t.nama}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-slate-500">{t.deskripsi}</span>
                  <span className="mt-2 block text-xs font-semibold text-teal-700">Kode {t.kodeKlasifikasi} · {t.fields.length} field</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="no-print">
        <Kartu>
          <button className="text-sm font-bold text-teal-700 hover:underline" onClick={() => setTemplate(null)}>← Semua Template</button>
          <h2 className="mt-2 font-extrabold text-emerald-950">{template.ikon} {template.nama}</h2>
          <p className="mt-1 text-sm text-slate-500">{template.deskripsi} Kode klasifikasi {template.kodeKlasifikasi}, nomor terbit otomatis saat disimpan.</p>
          {galat && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{galat}</p>}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {template.fields.map((fld) => (
              <div key={fld.kunci} className={fld.tipe === "textarea" ? "sm:col-span-2" : ""}>
                <label className="label">{fld.label}{fld.wajib ? " *" : ""}</label>
                {fld.tipe === "textarea" ? (
                  <textarea className="input" rows={3} placeholder={fld.placeholder} value={nilai[fld.kunci] ?? ""}
                    onChange={(e) => setNilai({ ...nilai, [fld.kunci]: e.target.value })} />
                ) : fld.tipe === "pilihan" ? (
                  <select className="input" value={nilai[fld.kunci] ?? ""} onChange={(e) => setNilai({ ...nilai, [fld.kunci]: e.target.value })}>
                    <option value="">— pilih —</option>
                    {fld.pilihan?.map((p) => <option key={p}>{p}</option>)}
                  </select>
                ) : (
                  <input className="input" type={fld.tipe === "tanggal" ? "date" : fld.tipe === "angka" ? "number" : "text"}
                    placeholder={fld.placeholder} value={nilai[fld.kunci] ?? ""}
                    onChange={(e) => setNilai({ ...nilai, [fld.kunci]: e.target.value })} />
                )}
                {fld.bantuan && <p className="mt-1 text-xs text-slate-500">{fld.bantuan}</p>}
              </div>
            ))}
            <div>
              <label className="label">Penandatangan</label>
              <select className="input" value={jabatan} onChange={(e) => {
                setJabatan(e.target.value);
                setNamaPejabat(e.target.value === "Kepala Desa" ? PEJABAT.kepalaDesa : PEJABAT.sekretarisDesa);
              }}>
                <option>Kepala Desa</option>
                <option>Sekretaris Desa</option>
              </select>
            </div>
            <div>
              <label className="label">Nama Pejabat</label>
              <input className="input" value={namaPejabat} onChange={(e) => setNamaPejabat(e.target.value)} />
            </div>
            <div>
              <label className="label">Tanggal Surat</label>
              <input className="input" type="date" value={tanggalSurat} onChange={(e) => setTanggalSurat(e.target.value)} />
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn" disabled={mengirim} onClick={terbitkan}>{mengirim ? "Menerbitkan…" : "Terbitkan & Simpan"}</button>
            <button className="btn-ghost" onClick={() => window.print()}>🖨️ Cetak Preview</button>
          </div>
        </Kartu>
      </div>
      <PreviewSurat template={template} nilai={nilai} penandatangan={{ jabatan, nama: namaPejabat }} tanggalSurat={tanggalSurat} />
    </div>
  );
}
