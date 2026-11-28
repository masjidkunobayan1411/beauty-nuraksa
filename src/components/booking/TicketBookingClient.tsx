'use client';

import * as React from 'react';
import { ArrowLeft, ArrowRight, Banknote, CheckCircle2, Info, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InputField, TextareaField } from '@/components/ui/FormField';
import { AlertBanner, ErrorState } from '@/components/ui/States';
import { BookingConfirmationCard } from '@/components/booking/BookingConfirmationCard';
import { formatRupiah, formatWitaDateLabel, todayWitaDate } from '@/lib/formatting';
import { ticketBookingSchema } from '@/lib/validation/schemas';
import type { ApiResponse, TicketBookingCreatedResult } from '@/types';

interface TicketBookingClientProps {
  hargaDomestik: number;
  hargaMancanegara: number;
  dailyLimit: number | null;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tkt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function TicketBookingClient({
  hargaDomestik,
  hargaMancanegara,
  dailyLimit,
}: TicketBookingClientProps) {
  const minDate = React.useMemo(() => todayWitaDate(), []);
  const [step, setStep] = React.useState<1 | 2 | 3>(1);

  const [tanggalKunjungan, setTanggalKunjungan] = React.useState<string>(minDate);
  const [jumlahDomestik, setJumlahDomestik] = React.useState<number>(1);
  const [jumlahMancanegara, setJumlahMancanegara] = React.useState<number>(0);
  const [nama, setNama] = React.useState<string>('');
  const [nomorWhatsapp, setNomorWhatsapp] = React.useState<string>('');
  const [email, setEmail] = React.useState<string>('');
  const [catatan, setCatatan] = React.useState<string>('');

  const [idempotencyKey, setIdempotencyKey] = React.useState<string>(() =>
    generateIdempotencyKey()
  );
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [submitError, setSubmitError] = React.useState<string>('');
  const [submitting, setSubmitting] = React.useState<boolean>(false);
  const [createdResult, setCreatedResult] = React.useState<TicketBookingCreatedResult | null>(null);

  const subtotalDomestik = jumlahDomestik * hargaDomestik;
  const subtotalMancanegara = jumlahMancanegara * hargaMancanegara;
  const totalBiaya = subtotalDomestik + subtotalMancanegara;
  const totalPengunjung = jumlahDomestik + jumlahMancanegara;

  const validateStep1 = (): boolean => {
    const errors: Record<string, string> = {};
    if (!tanggalKunjungan || tanggalKunjungan < minDate) {
      errors.tanggal_kunjungan = 'Tanggal kunjungan minimal hari ini (zona waktu WITA).';
    }
    if (totalPengunjung < 1) {
      errors.jumlah_domestik = 'Minimal terdapat 1 pengunjung domestik atau mancanegara.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateAll = (): boolean => {
    const parsed = ticketBookingSchema.safeParse({
      tanggal_kunjungan: tanggalKunjungan,
      jumlah_domestik: jumlahDomestik,
      jumlah_mancanegara: jumlahMancanegara,
      nama,
      nomor_whatsapp: nomorWhatsapp,
      email,
      catatan,
      idempotency_key: idempotencyKey,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] || 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      });
      setFieldErrors(nextErrors);
      return false;
    }

    if (tanggalKunjungan < minDate) {
      setFieldErrors({ tanggal_kunjungan: 'Tanggal kunjungan tidak boleh di masa lalu (WITA).' });
      return false;
    }

    setFieldErrors({});
    return true;
  };

  const handleGoStep = (target: 1 | 2 | 3) => {
    if (target > 1 && !validateStep1()) {
      setStep(1);
      return;
    }
    if (target === 3 && !validateAll()) {
      setStep(2);
      return;
    }
    setStep(target);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!validateAll()) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/public/bookings/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tanggal_kunjungan: tanggalKunjungan,
          jumlah_domestik: jumlahDomestik,
          jumlah_mancanegara: jumlahMancanegara,
          nama,
          nomor_whatsapp: nomorWhatsapp,
          email,
          catatan,
          idempotency_key: idempotencyKey,
        }),
      });

      const json = (await response.json()) as ApiResponse<TicketBookingCreatedResult>;
      if (!response.ok || !json.success || !json.data) {
        setSubmitError(json.message || 'Gagal mencatat pemesanan tiket.');
        return;
      }

      setCreatedResult(json.data);
    } catch {
      setSubmitError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setCreatedResult(null);
    setStep(1);
    setJumlahDomestik(1);
    setJumlahMancanegara(0);
    setNama('');
    setNomorWhatsapp('');
    setEmail('');
    setCatatan('');
    setFieldErrors({});
    setSubmitError('');
    setIdempotencyKey(generateIdempotencyKey());
  };

  if (createdResult) {
    return (
      <BookingConfirmationCard
        kind="TIKET"
        booking={createdResult.booking}
        qrPayload={createdResult.qr_payload}
        paymentInstruction={createdResult.payment_instruction}
        onReset={handleReset}
      />
    );
  }

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Progress Steps */}
      <nav aria-label="Tahapan pemesanan tiket">
        <ol className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
          {[
            { num: 1 as const, label: 'Informasi Kunjungan' },
            { num: 2 as const, label: 'Data Pemesan' },
            { num: 3 as const, label: 'Ringkasan dan Kirim' },
          ].map((item) => {
            const isCurrent = step === item.num;
            const isDone = step > item.num;
            return (
              <li key={item.num}>
                <button
                  type="button"
                  onClick={() => handleGoStep(item.num)}
                  className={`w-full min-h-[56px] rounded-xl p-gutter-md flex items-center gap-gutter-md text-left transition-colors border ${
                    isCurrent
                      ? 'bg-light-surface-container-low border-2 border-forest-green shadow-sm'
                      : 'bg-light-surface-container-low border-light-outline-variant/60 hover:border-forest-green/50'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-full font-headline text-label-lg flex items-center justify-center shrink-0 ${
                      isCurrent || isDone
                        ? 'bg-forest-green text-on-forest-green'
                        : 'bg-soft-gray text-deep-navy'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> : item.num}
                  </span>
                  <div>
                    <span className="block font-label text-label-sm text-text-gray">
                      Langkah {item.num}
                    </span>
                    <span className="block font-headline text-title-md text-deep-navy">
                      {item.label}
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-7 flex flex-col gap-gutter-lg" noValidate>
          {submitError && (
            <ErrorState title="Pemesanan Belum Dapat Diproses" message={submitError} />
          )}

          {step === 1 && (
            <Card variant="white" className="p-gutter-xl flex flex-col gap-gutter-lg">
              <div className="border-b border-light-outline-variant/40 pb-gutter-md">
                <span className="font-label text-label-sm uppercase tracking-wider text-forest-green">
                  LANGKAH 1 DARI 3
                </span>
                <h2 className="font-headline text-headline-md text-deep-navy mt-1">
                  Informasi Kunjungan
                </h2>
              </div>

              <InputField
                id="tanggal-kunjungan"
                label="Tanggal Kunjungan (WITA)"
                type="date"
                min={minDate}
                required
                value={tanggalKunjungan}
                onChange={(e) => setTanggalKunjungan(e.target.value)}
                error={fieldErrors.tanggal_kunjungan}
                hint={
                  dailyLimit
                    ? `Batas kunjungan harian yang berlaku: ${dailyLimit} orang per hari.`
                    : 'Pilih tanggal rencana kedatangan Anda di Tahura Nuraksa.'
                }
              />

              {/* Domestik Stepper */}
              <div className="rounded-xl bg-cream p-gutter-lg border border-light-outline-variant/50 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                <div>
                  <h3 className="font-headline text-title-md text-deep-navy">
                    Pengunjung Domestik (Indonesia)
                  </h3>
                  <p className="font-body text-body-sm text-text-gray tabular-nums">
                    {formatRupiah(hargaDomestik)} / orang
                  </p>
                </div>
                <div className="flex items-center gap-gutter-md">
                  <button
                    type="button"
                    aria-label="Kurangi pengunjung domestik"
                    onClick={() => setJumlahDomestik((v) => Math.max(0, v - 1))}
                    className="w-11 h-11 rounded-full border border-forest-green text-forest-green flex items-center justify-center hover:bg-forest-green hover:text-on-forest-green transition-colors"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <input
                    id="jumlah-domestik-input"
                    aria-label="Jumlah pengunjung domestik"
                    type="number"
                    min={0}
                    max={500}
                    value={jumlahDomestik}
                    onChange={(e) =>
                      setJumlahDomestik(Math.max(0, Math.min(500, Number(e.target.value) || 0)))
                    }
                    className="w-16 min-h-[44px] text-center rounded-lg border border-light-outline-variant bg-white font-headline text-title-md text-deep-navy tabular-nums"
                  />
                  <button
                    type="button"
                    aria-label="Tambah pengunjung domestik"
                    onClick={() => setJumlahDomestik((v) => Math.min(500, v + 1))}
                    className="w-11 h-11 rounded-full bg-forest-green text-on-forest-green flex items-center justify-center hover:bg-dark-forest transition-colors"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Mancanegara Stepper */}
              <div className="rounded-xl bg-cream p-gutter-lg border border-light-outline-variant/50 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                <div>
                  <h3 className="font-headline text-title-md text-deep-navy">
                    Pengunjung Mancanegara (Asing)
                  </h3>
                  <p className="font-body text-body-sm text-text-gray tabular-nums">
                    {formatRupiah(hargaMancanegara)} / orang
                  </p>
                </div>
                <div className="flex items-center gap-gutter-md">
                  <button
                    type="button"
                    aria-label="Kurangi pengunjung mancanegara"
                    onClick={() => setJumlahMancanegara((v) => Math.max(0, v - 1))}
                    className="w-11 h-11 rounded-full border border-forest-green text-forest-green flex items-center justify-center hover:bg-forest-green hover:text-on-forest-green transition-colors"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <input
                    id="jumlah-mancanegara-input"
                    aria-label="Jumlah pengunjung mancanegara"
                    type="number"
                    min={0}
                    max={500}
                    value={jumlahMancanegara}
                    onChange={(e) =>
                      setJumlahMancanegara(Math.max(0, Math.min(500, Number(e.target.value) || 0)))
                    }
                    className="w-16 min-h-[44px] text-center rounded-lg border border-light-outline-variant bg-white font-headline text-title-md text-deep-navy tabular-nums"
                  />
                  <button
                    type="button"
                    aria-label="Tambah pengunjung mancanegara"
                    onClick={() => setJumlahMancanegara((v) => Math.min(500, v + 1))}
                    className="w-11 h-11 rounded-full bg-forest-green text-on-forest-green flex items-center justify-center hover:bg-dark-forest transition-colors"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {fieldErrors.jumlah_domestik && (
                <AlertBanner tone="error" message={fieldErrors.jumlah_domestik} />
              )}

              <div className="flex justify-end pt-2">
                <Button variant="primary" size="lg" onClick={() => handleGoStep(2)}>
                  <span>Lanjut ke Data Pemesan</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            </Card>
          )}

          {step === 2 && (
            <Card variant="white" className="p-gutter-xl flex flex-col gap-gutter-lg">
              <div className="border-b border-light-outline-variant/40 pb-gutter-md">
                <span className="font-label text-label-sm uppercase tracking-wider text-forest-green">
                  LANGKAH 2 DARI 3
                </span>
                <h2 className="font-headline text-headline-md text-deep-navy mt-1">
                  Informasi Pemesan
                </h2>
              </div>

              <InputField
                id="nama-pemesan"
                label="Nama Lengkap Pemesan"
                required
                placeholder="Masukkan nama sesuai identitas"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                error={fieldErrors.nama}
              />

              <InputField
                id="nomor-whatsapp"
                label="Nomor WhatsApp"
                type="tel"
                required
                placeholder="Contoh: 081234567890"
                value={nomorWhatsapp}
                onChange={(e) => setNomorWhatsapp(e.target.value)}
                error={fieldErrors.nomor_whatsapp}
                hint="Digunakan sebagai verifikasi saat mengecek status booking Anda."
              />

              <InputField
                id="email-pemesan"
                label="Email (Opsional)"
                type="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
              />

              <TextareaField
                id="catatan-booking"
                label="Catatan Kunjungan (Opsional)"
                placeholder="Tambahkan catatan jika diperlukan"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                error={fieldErrors.catatan}
              />

              <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-2">
                <Button variant="outline" onClick={() => setStep(1)}>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Kembali</span>
                </Button>
                <Button variant="primary" size="lg" onClick={() => handleGoStep(3)}>
                  <span>Tinjau Ringkasan</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            </Card>
          )}

          {step === 3 && (
            <Card variant="white" className="p-gutter-xl flex flex-col gap-gutter-lg">
              <div className="border-b border-light-outline-variant/40 pb-gutter-md">
                <span className="font-label text-label-sm uppercase tracking-wider text-forest-green">
                  LANGKAH 3 DARI 3
                </span>
                <h2 className="font-headline text-headline-md text-deep-navy mt-1">
                  Konfirmasi Pemesanan Tiket
                </h2>
              </div>

              <dl className="divide-y divide-light-outline-variant/40 font-body text-body-sm">
                <div className="py-2.5 flex justify-between gap-2">
                  <dt className="text-text-gray">Tanggal Kunjungan</dt>
                  <dd className="font-semibold text-deep-navy">
                    {formatWitaDateLabel(tanggalKunjungan)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-2">
                  <dt className="text-text-gray">Pengunjung Domestik</dt>
                  <dd className="font-medium text-deep-navy tabular-nums">
                    {jumlahDomestik} x {formatRupiah(hargaDomestik)} ={' '}
                    {formatRupiah(subtotalDomestik)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-2">
                  <dt className="text-text-gray">Pengunjung Mancanegara</dt>
                  <dd className="font-medium text-deep-navy tabular-nums">
                    {jumlahMancanegara} x {formatRupiah(hargaMancanegara)} ={' '}
                    {formatRupiah(subtotalMancanegara)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-2">
                  <dt className="text-text-gray">Pemesan</dt>
                  <dd className="font-semibold text-deep-navy text-right">
                    {nama} ({nomorWhatsapp})
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-2">
                  <dt className="font-semibold text-deep-navy">Total Biaya</dt>
                  <dd className="font-headline text-title-lg text-forest-green tabular-nums">
                    {formatRupiah(totalBiaya)}
                  </dd>
                </div>
              </dl>

              <AlertBanner
                tone="info"
                message="Booking akan tercatat dengan status pembayaran BELUM_BAYAR. Pembayaran dilakukan secara tunai langsung kepada petugas saat tiba di lokasi Tahura Nuraksa."
              />

              <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-2">
                <Button variant="outline" onClick={() => setStep(2)} disabled={submitting}>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Ubah Data</span>
                </Button>
                <Button type="submit" variant="primary" size="lg" loading={submitting}>
                  <span>Konfirmasi Pemesanan Tiket</span>
                </Button>
              </div>
            </Card>
          )}
        </form>

        {/* Right Sticky Summary Card */}
        <aside className="lg:col-span-5 lg:sticky lg:top-28">
          <Card variant="navy" className="p-gutter-xl space-y-gutter-lg border border-golden-yellow/35">
            <div className="flex items-center justify-between border-b border-on-deep-navy/15 pb-gutter-md">
              <h2 className="font-headline text-title-lg text-on-deep-navy">Ringkasan Biaya</h2>
              <span className="rounded-full bg-forest-green text-golden-yellow px-3 py-1 font-label text-label-sm">
                WITA
              </span>
            </div>

            <div className="space-y-gutter-sm text-body-sm">
              <div className="flex justify-between text-on-deep-navy/85">
                <span>Tanggal Kunjungan</span>
                <span className="font-medium text-on-deep-navy">
                  {formatWitaDateLabel(tanggalKunjungan)}
                </span>
              </div>
              <div className="flex justify-between text-on-deep-navy/85">
                <span>
                  Domestik ({jumlahDomestik} x {formatRupiah(hargaDomestik)})
                </span>
                <span className="font-mono tabular-nums text-on-deep-navy">
                  {formatRupiah(subtotalDomestik)}
                </span>
              </div>
              <div className="flex justify-between text-on-deep-navy/85">
                <span>
                  Mancanegara ({jumlahMancanegara} x {formatRupiah(hargaMancanegara)})
                </span>
                <span className="font-mono tabular-nums text-on-deep-navy">
                  {formatRupiah(subtotalMancanegara)}
                </span>
              </div>
              <div className="flex justify-between text-sage-green pt-2 border-t border-on-deep-navy/15">
                <span>Total Pengunjung</span>
                <span className="font-semibold tabular-nums">{totalPengunjung} orang</span>
              </div>
            </div>

            <div className="rounded-xl bg-dark-forest p-gutter-md border border-on-deep-navy/15 flex items-baseline justify-between">
              <span className="font-label text-label-lg text-sage-green">Total Tagihan</span>
              <span className="font-display text-headline-md text-golden-yellow tabular-nums">
                {formatRupiah(totalBiaya)}
              </span>
            </div>

            <div className="space-y-2 text-body-sm text-on-deep-navy/85">
              <div className="flex items-start gap-2">
                <Banknote className="w-4 h-4 text-golden-yellow shrink-0 mt-0.5" aria-hidden="true" />
                <span>Pembayaran dilakukan tunai langsung di loket Tahura Nuraksa.</span>
              </div>
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-sage-green shrink-0 mt-0.5" aria-hidden="true" />
                <span>Harga diverifikasi ulang dan dikunci di server saat konfirmasi.</span>
              </div>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
