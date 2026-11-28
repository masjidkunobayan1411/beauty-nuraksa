import { z } from 'zod';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const whatsappRegex = /^(\+?62|0)[0-9]{8,14}$/;

export const ticketBookingSchema = z
  .object({
    tanggal_kunjungan: z.string().regex(dateRegex, 'Tanggal kunjungan harus berformat YYYY-MM-DD.'),
    jumlah_domestik: z.coerce.number().int().min(0).max(500),
    jumlah_mancanegara: z.coerce.number().int().min(0).max(500),
    nama: z.string().trim().min(2, 'Nama pemesan minimal 2 karakter.').max(100),
    nomor_whatsapp: z
      .string()
      .trim()
      .transform((v) => v.replace(/[^\d+]/g, ''))
      .refine((v) => whatsappRegex.test(v), 'Nomor WhatsApp tidak valid (contoh 081234567890).'),
    email: z
      .string()
      .trim()
      .email('Format email tidak valid.')
      .max(120)
      .optional()
      .or(z.literal('')),
    catatan: z.string().trim().max(300).optional().or(z.literal('')),
    idempotency_key: z.string().trim().min(8).max(120).optional(),
  })
  .refine((data) => data.jumlah_domestik + data.jumlah_mancanegara >= 1, {
    message: 'Minimal terdapat 1 pengunjung domestik atau mancanegara.',
    path: ['jumlah_domestik'],
  });

export const campingAvailabilitySchema = z
  .object({
    tanggal_checkin: z.string().regex(dateRegex, 'Tanggal check-in harus berformat YYYY-MM-DD.'),
    tanggal_checkout: z.string().regex(dateRegex, 'Tanggal check-out harus berformat YYYY-MM-DD.'),
    jumlah_area: z.coerce.number().int().min(1, 'Jumlah area kemah minimal 1.').max(100),
  })
  .refine((data) => data.tanggal_checkout > data.tanggal_checkin, {
    message: 'Tanggal check-out harus lebih besar daripada tanggal check-in.',
    path: ['tanggal_checkout'],
  });

export const campingBookingSchema = z
  .object({
    tanggal_checkin: z.string().regex(dateRegex, 'Tanggal check-in harus berformat YYYY-MM-DD.'),
    tanggal_checkout: z.string().regex(dateRegex, 'Tanggal check-out harus berformat YYYY-MM-DD.'),
    jumlah_area: z.coerce.number().int().min(1, 'Jumlah area kemah minimal 1.').max(100),
    nama: z.string().trim().min(2, 'Nama pemesan minimal 2 karakter.').max(100),
    nomor_whatsapp: z
      .string()
      .trim()
      .transform((v) => v.replace(/[^\d+]/g, ''))
      .refine((v) => whatsappRegex.test(v), 'Nomor WhatsApp tidak valid (contoh 081234567890).'),
    email: z
      .string()
      .trim()
      .email('Format email tidak valid.')
      .max(120)
      .optional()
      .or(z.literal('')),
    catatan: z.string().trim().max(300).optional().or(z.literal('')),
    idempotency_key: z.string().trim().min(8).max(120).optional(),
  })
  .refine((data) => data.tanggal_checkout > data.tanggal_checkin, {
    message: 'Tanggal check-out harus lebih besar daripada tanggal check-in.',
    path: ['tanggal_checkout'],
  });

export const checkBookingSchema = z.object({
  booking_code: z.string().trim().min(4, 'Kode booking wajib diisi.').max(40),
  nomor_whatsapp: z
    .string()
    .trim()
    .transform((v) => v.replace(/[^\d+]/g, ''))
    .refine((v) => whatsappRegex.test(v), 'Nomor WhatsApp verifikasi tidak valid.'),
});

export const loginSchema = z.object({
  username: z.string().trim().min(3, 'Username wajib diisi.').max(40),
  password: z.string().min(4, 'Password wajib diisi.').max(120),
});

export const cashPaymentSchema = z.object({
  booking_code: z.string().trim().min(4).max(40),
  uang_diterima: z.coerce.number().finite().positive('Jumlah uang diterima harus lebih besar dari 0.'),
  catatan: z.string().trim().max(250).optional().or(z.literal('')),
});

export const cancelBookingSchema = z.object({
  id: z.string().trim().min(4).max(64),
  alasan: z.string().trim().min(3, 'Alasan pembatalan wajib diisi minimal 3 karakter.').max(250),
});

export const adminCreateSchema = z.object({
  nama: z.string().trim().min(2).max(80),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._-]{4,32}$/, 'Username 4-32 karakter huruf kecil, angka, titik, atau garis bawah.'),
  password: z.string().min(8, 'Password minimal 8 karakter.').max(120),
  role: z.enum(['ADMIN', 'SUPER_ADMIN']),
});

export const adminUpdateSchema = z.object({
  admin_id: z.string().trim().min(4).max(64),
  nama: z.string().trim().min(2).max(80).optional(),
  role: z.enum(['ADMIN', 'SUPER_ADMIN']).optional(),
  status: z.enum(['AKTIF', 'NONAKTIF']).optional(),
  reset_password: z.string().min(8).max(120).optional().or(z.literal('')),
});

export const changePasswordSchema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(8, 'Password baru minimal 8 karakter.').max(120),
});

export const campingCapacityActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('update_capacity'),
    kapasitas_default: z.coerce.number().int().min(1).max(5000).optional(),
    tanggal: z.string().regex(dateRegex).optional(),
    kapasitas_total: z.coerce.number().int().min(0).max(5000).optional(),
  }),
  z.object({
    action: z.literal('close_date'),
    tanggal: z.string().regex(dateRegex),
    alasan_penutupan: z.string().trim().max(250).optional(),
  }),
  z.object({
    action: z.literal('reopen_date'),
    tanggal: z.string().regex(dateRegex),
  }),
]);

export const galleryManageSchema = z.object({
  operation: z.enum(['CREATE', 'UPDATE', 'DELETE']),
  galeri_id: z.string().trim().optional(),
  judul: z.string().trim().max(120).optional(),
  deskripsi: z.string().trim().max(300).optional(),
  image_url: z.string().trim().max(1000).optional(),
  urutan: z.coerce.number().int().min(0).max(999).optional(),
  status: z.enum(['AKTIF', 'NONAKTIF']).optional(),
});
