"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { INDUSTRY_OPTIONS } from "@/constants/scoring-weights";
import { ArrowRight, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { parseApiJson } from "@/lib/parse-api-response";

export default function NewAuditPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    companyName: "",
    contactName: "",
    phone: "",
    email: "",
    website: "",
    industry: "",
    notes: "",
    periodMode: "month",
    consentAccepted: false,
  });

  const updateField = (field: string, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.consentAccepted) {
      setError("Необходимо подтвердить согласие на обработку данных");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const text = await res.text();
      const audit = parseApiJson<{ id: string }>(text, res.status, res.ok);
      if (!audit?.id) {
        throw new Error("Сервер не вернул id созданного аудита");
      }
      router.push(`/audits/${audit.id}/run`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Новый аудит</h1>
        <p className="text-muted-foreground mt-1">Заполните информацию о клиенте для начала аудита</p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">Информация о компании</CardTitle>
            <CardDescription>Основные данные о клиенте</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="companyName">Название компании *</Label>
              <Input
                id="companyName"
                value={form.companyName}
                onChange={(e) => updateField("companyName", e.target.value)}
                placeholder="ООО Компания"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contactName">Контактное лицо</Label>
                <Input
                  id="contactName"
                  value={form.contactName}
                  onChange={(e) => updateField("contactName", e.target.value)}
                  placeholder="Иван Иванов"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Телефон</Label>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  placeholder="+7 999 123 45 67"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="client@company.ru"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="website">Сайт</Label>
                <Input
                  id="website"
                  value={form.website}
                  onChange={(e) => updateField("website", e.target.value)}
                  placeholder="company.ru"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="industry">Отрасль</Label>
              <NativeSelect
                id="industry"
                value={form.industry}
                onChange={(e) => updateField("industry", e.target.value)}
                options={INDUSTRY_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                placeholder="Выберите отрасль"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Примечания</Label>
              <Textarea
                id="notes"
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                placeholder="Дополнительная информация о клиенте..."
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">Параметры аудита</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Период расчёта</Label>
              <div className="flex rounded-lg border border-[hsl(var(--color-border)/0.4)] overflow-hidden w-fit">
                {[
                  { value: "day", label: "День" },
                  { value: "month", label: "Месяц" },
                  { value: "quarter", label: "Квартал" },
                  { value: "year", label: "Год" },
                ].map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => updateField("periodMode", p.value)}
                    className={cn(
                      "px-4 py-2 text-sm font-medium transition-all",
                      form.periodMode === p.value
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6 border-primary/20">
          <CardContent className="p-6">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.consentAccepted}
                onChange={(e) => updateField("consentAccepted", e.target.checked)}
                className="mt-1 h-4 w-4 rounded accent-primary"
              />
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Shield className="h-4 w-4 text-primary" />
                  <span className="font-medium text-sm">Согласие на обработку данных</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Я подтверждаю согласие на обработку данных компании клиента в целях проведения
                  аудита эффективности бизнеса. Данные хранятся на сервере AI Delivery и не передаются третьим лицам.
                </p>
              </div>
            </label>
          </CardContent>
        </Card>

        {error && (
          <p className="text-sm text-destructive mb-4">{error}</p>
        )}

        <Button type="submit" size="lg" className="w-full gap-2" disabled={loading || !form.consentAccepted}>
          {loading ? "Создание..." : "Начать аудит"}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
