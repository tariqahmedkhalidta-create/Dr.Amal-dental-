import Link from "next/link";
import { AlertTriangle, Boxes, FlaskConical, Package, Plus, TrendingUp } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { dictionaries, getLocale } from "@/lib/i18n";
import { repo } from "@/lib/repo";
import { createLabOrderAction, restockAction, updateLabStatusAction } from "@/app/actions";
import { LabBadge } from "@/components/badges";
import { Modal } from "@/components/modal";
import {
  Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Field, Input, Label, PageHeader, Select, StatCard, Table, Td, Textarea, Th, Tr,
} from "@/components/ui";
import { cn, formatDate, ltrIsolate, money, num } from "@/lib/utils";

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; ok?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const locale = await getLocale();
  const dict = dictionaries[locale];
  if (!["ADMIN", "RECEPTIONIST"].includes(user.role)) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">{dict.common.notAuthorized}</Card>;
  }

  const tab = params.tab === "labs" ? "labs" : "stock";
  const [stock, labs, patients] = await Promise.all([
    repo.getStock(),
    repo.getLabs(),
    repo.listPatients({ perPage: 2000 }),
  ]);
  const lowStock = stock.filter((item) => item.quantity <= item.minQuantity);
  const stockValue = stock.reduce((sum, item) => sum + item.quantity * item.cost, 0);
  const openLabs = labs.filter((lab) => lab.status !== "RECEIVED");
  const overdue = labs.filter((lab) => lab.status !== "RECEIVED" && new Date(lab.dueDate) < new Date());

  return (
    <div>
      <PageHeader
        title={dict.inventory.title}
        subtitle={dict.inventory.subtitle}
        actions={
          <Modal label={dict.inventory.newLabOrder} title={dict.inventory.newLabOrder} icon={<Plus className="size-4" />}>
            <form action={createLabOrderAction} className="space-y-3">
              <Field>
                <Label htmlFor="labPatient">{dict.appointments.selectPatient}</Label>
                <Select id="labPatient" name="patientId" required defaultValue="">
                  <option value="" disabled>{dict.appointments.selectPatient}</option>
                  {patients.items.map((patient) => (
                    <option key={patient.id} value={patient.id}>{patient.name} · {ltrIsolate(patient.phone)}</option>
                  ))}
                </Select>
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <Label htmlFor="labName">{dict.inventory.labName}</Label>
                  <Select id="labName" name="labName" defaultValue="Riyadh Dental Lab">
                    {["Riyadh Dental Lab", "Al-Faisal Prosthetics", "Smile Craft Lab"].map((lab) => <option key={lab} value={lab}>{lab}</option>)}
                  </Select>
                </Field>
                <Field>
                  <Label htmlFor="typeAr">{dict.inventory.type} (AR)</Label>
                  <Input id="typeAr" name="typeAr" defaultValue="تاج زيركون" required />
                </Field>
                <Field>
                  <Label htmlFor="typeEn">{dict.inventory.type} (EN)</Label>
                  <Input id="typeEn" name="typeEn" defaultValue="Zirconia crown" dir="ltr" required />
                </Field>
                <Field>
                  <Label htmlFor="labTooth">{dict.inventory.tooth}</Label>
                  <Input id="labTooth" name="toothNo" type="number" min={11} max={48} placeholder={dict.common.optional} />
                </Field>
                <Field>
                  <Label htmlFor="dueDate">{dict.inventory.dueDate}</Label>
                  <Input id="dueDate" name="dueDate" type="date" required />
                </Field>
                <Field>
                  <Label htmlFor="cost">{dict.inventory.cost}</Label>
                  <Input id="cost" name="cost" type="number" min={0} defaultValue={800} />
                </Field>
              </div>
              <Field>
                <Label htmlFor="labNotes">{dict.inventory.notes}</Label>
                <Textarea id="labNotes" name="notes" rows={2} />
              </Field>
              <Button type="submit" className="w-full">{dict.inventory.create}</Button>
            </form>
          </Modal>
        }
      />

      {params.ok === "lab" ? <Alert tone="success" className="mb-4">{dict.inventory.labCreated}</Alert> : null}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={dict.inventory.stock} value={num(stock.length, locale)} icon={<Package className="size-5" />} />
        <StatCard label={dict.inventory.lowStock} value={num(lowStock.length, locale)} icon={<AlertTriangle className="size-5" />} tone="amber" hint={`${dict.inventory.itemsBelow}`} />
        <StatCard label={dict.inventory.totalValue} value={money(stockValue, locale)} icon={<TrendingUp className="size-5" />} tone="teal" />
        <StatCard label={dict.inventory.labOrders} value={num(openLabs.length, locale)} icon={<FlaskConical className="size-5" />} tone="violet" hint={`${overdue.length} ${dict.inventory.overdue}`} />
      </div>

      <div className="mb-4 flex rounded-lg border border-border bg-white p-0.5 w-fit">
        {[
          { key: "stock", label: dict.inventory.stock, count: stock.length },
          { key: "labs", label: dict.inventory.labOrders, count: labs.length },
        ].map((item) => (
          <Link
            key={item.key}
            href={`/inventory?tab=${item.key}`}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-4 py-1.5 text-[11px] font-bold",
              tab === item.key ? "bg-teal-600 text-white" : "text-muted-foreground hover:text-slate-800",
            )}
          >
            {item.label}
            <span className={cn("rounded-full px-1.5 text-[9px]", tab === item.key ? "bg-white/20" : "bg-muted")}>{item.count}</span>
          </Link>
        ))}
      </div>

      {tab === "stock" ? (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>{dict.inventory.stock}</CardTitle>
            {lowStock.length > 0 ? <Badge variant="warning"><AlertTriangle className="size-3" /> {lowStock.length} {dict.inventory.lowStock}</Badge> : null}
          </CardHeader>
          <CardContent className="px-0">
            {stock.length === 0 ? (
              <div className="p-6"><EmptyState title={dict.common.noData} icon={<Boxes className="size-7" />} /></div>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>{dict.inventory.item}</Th>
                    <Th className="hidden sm:table-cell">{dict.inventory.sku}</Th>
                    <Th>{dict.inventory.quantity}</Th>
                    <Th className="hidden md:table-cell">{dict.inventory.minQuantity}</Th>
                    <Th className="hidden lg:table-cell">{dict.inventory.supplier}</Th>
                    <Th>{dict.common.status}</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {stock.map((item) => {
                    const low = item.quantity <= item.minQuantity;
                    const out = item.quantity === 0;
                    return (
                      <Tr key={item.id}>
                        <Td>
                          <p className="text-xs font-semibold text-slate-800">{locale === "ar" ? item.nameAr : item.nameEn}</p>
                          <p className="text-[10px] text-muted-foreground">{locale === "ar" ? item.nameEn : item.nameAr} · {item.category}</p>
                        </Td>
                        <Td className="hidden text-[11px] text-muted-foreground sm:table-cell" dir="ltr">{item.sku}</Td>
                        <Td>
                          <span className={cn("text-xs font-bold", out ? "text-rose-600" : low ? "text-amber-600" : "text-slate-800")}>{item.quantity}</span>
                          <span className="ms-1 text-[9px] text-muted-foreground">{item.unit}</span>
                        </Td>
                        <Td className="hidden text-[11px] text-muted-foreground md:table-cell">{item.minQuantity}</Td>
                        <Td className="hidden text-[10px] text-muted-foreground lg:table-cell">{item.supplier}</Td>
                        <Td>
                          {out ? <Badge variant="danger">{dict.inventory.outOfStock}</Badge> : low ? <Badge variant="warning">{dict.inventory.lowStock}</Badge> : <Badge variant="success">{dict.inventory.inStock}</Badge>}
                        </Td>
                        <Td>
                          <Modal label={dict.inventory.restock} title={`${dict.inventory.restock} — ${item.nameEn}`} variant="outline" size="sm">
                            <form action={restockAction} className="space-y-3">
                              <input type="hidden" name="id" value={item.id} />
                              <div className="rounded-lg bg-muted/40 p-3 text-xs">
                                {dict.inventory.quantity}: <strong>{item.quantity} {item.unit}</strong> · {dict.inventory.minQuantity}: {item.minQuantity}
                              </div>
                              <Field>
                                <Label htmlFor={`qty-${item.id}`}>{dict.inventory.restockHint}</Label>
                                <Input id={`qty-${item.id}`} name="qty" type="number" min={1} defaultValue={Math.max(10, item.minQuantity)} required />
                              </Field>
                              <Button type="submit" className="w-full">{dict.inventory.restock}</Button>
                            </form>
                          </Modal>
                        </Td>
                      </Tr>
                    );
                  })}
                </tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader><CardTitle>{dict.inventory.labOrders}</CardTitle></CardHeader>
          <CardContent className="px-0">
            {labs.length === 0 ? (
              <div className="p-6"><EmptyState title={dict.common.noData} icon={<FlaskConical className="size-7" />} /></div>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>{dict.common.patient}</Th>
                    <Th>{dict.inventory.labName}</Th>
                    <Th className="hidden md:table-cell">{dict.inventory.type}</Th>
                    <Th className="hidden sm:table-cell">{dict.inventory.tooth}</Th>
                    <Th>{dict.inventory.dueDate}</Th>
                    <Th>{dict.common.status}</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {labs.map((lab) => {
                    const isOverdue = lab.status !== "RECEIVED" && new Date(lab.dueDate) < new Date();
                    return (
                      <Tr key={lab.id}>
                        <Td><Link href={`/patients/${lab.patientId}`} className="text-xs font-semibold text-slate-800 hover:text-teal-700">{lab.patientName}</Link></Td>
                        <Td className="text-[11px] text-slate-600">{lab.labName}</Td>
                        <Td className="hidden text-[11px] text-slate-600 md:table-cell">{locale === "ar" ? lab.typeAr : lab.typeEn}</Td>
                        <Td className="hidden text-[11px] sm:table-cell">{lab.toothNo || "—"}</Td>
                        <Td>
                          <span className={cn("text-[11px]", isOverdue ? "font-bold text-rose-600" : "text-muted-foreground")}>{formatDate(lab.dueDate, locale)}</span>
                          {isOverdue ? <Badge variant="danger" className="ms-1">{dict.inventory.overdue}</Badge> : null}
                        </Td>
                        <Td><LabBadge status={lab.status} label={dict.inventory.status[lab.status]} /></Td>
                        <Td>
                          <form action={updateLabStatusAction} className="flex items-center justify-end gap-1">
                            <input type="hidden" name="id" value={lab.id} />
                            <select name="status" defaultValue={lab.status} className="h-7 rounded-md border border-input bg-white px-1 text-[10px]">
                              {(["SENT", "IN_PROGRESS", "RECEIVED", "DELAYED"] as const).map((status) => (
                                <option key={status} value={status}>{dict.inventory.status[status]}</option>
                              ))}
                            </select>
                            <Button type="submit" variant="outline" size="sm" className="h-7 px-2 text-[10px]">{dict.common.save}</Button>
                          </form>
                        </Td>
                      </Tr>
                    );
                  })}
                </tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
