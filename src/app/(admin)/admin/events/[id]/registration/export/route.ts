import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { getViewer, isReviewer } from "@/lib/data";
import { REG_STATUS, answerText, type RegField } from "@/lib/registration";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, profile, supabase } = await getViewer();
  if (!user || !isReviewer(profile)) return new NextResponse("Not allowed", { status: 403 });
  const { data: e } = await supabase.from("events").select("title, slug, reg_fields, reg_payment, team_mode").eq("id", id).maybeSingle();
  if (!e) return new NextResponse("Not found", { status: 404 });
  const { data: rows } = await supabase
    .from("event_registrations")
    .select("name, email, answers, txid, status, created_at, event_teams!event_registrations_team_id_fkey(name, code)")
    .eq("event_id", id)
    .order("created_at", { ascending: true });

  const fields = (e.reg_fields ?? []) as RegField[];
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Registrations");
  ws.columns = [
    { header: "#", key: "n", width: 5 },
    { header: "Submitted (Dhaka)", key: "at", width: 20 },
    { header: "Name", key: "name", width: 26 },
    { header: "Email", key: "email", width: 30 },
    ...fields.map((f) => ({ header: f.label, key: `f_${f.id}`, width: Math.min(40, Math.max(14, f.label.length + 4)) })),
    ...(e.reg_payment ? [{ header: "bKash TrxID", key: "txid", width: 18 }] : []),
    ...(e.team_mode ? [{ header: "Team", key: "team", width: 22 }, { header: "Team code", key: "team_code", width: 12 }] : []),
    { header: "Status", key: "status", width: 18 },
  ];
  (rows ?? []).forEach((r, i) => {
    const row: Record<string, string | number> = {
      n: i + 1,
      at: new Date(r.created_at).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }),
      name: r.name,
      email: r.email,
      txid: r.txid ?? "",
      status: REG_STATUS[r.status] ?? r.status,
      team: (r as unknown as { event_teams?: { name: string } | null }).event_teams?.name ?? "",
      team_code: (r as unknown as { event_teams?: { code: string } | null }).event_teams?.code ?? "",
    };
    for (const f of fields) row[`f_${f.id}`] = answerText((r.answers as Record<string, unknown>)[f.id]);
    ws.addRow(row);
  });
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: "frozen", ySplit: 1 }];
  const buf = await wb.xlsx.writeBuffer();
  const name = `${e.slug}-registrations.xlsx`;
  return new NextResponse(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
