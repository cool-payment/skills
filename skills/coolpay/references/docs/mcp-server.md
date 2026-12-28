# Asisten AI (MCP)

Hubungkan asisten AI ke akun CoolPay, lalu minta lewat percakapan. Misalnya, "Buatkan link pembayaran Rp 75.000 untuk pesanan INV-2001."

> **Untuk sekarang hanya sandbox.** MCP server baru menerima API key sandbox.

## 1. Hubungkan aplikasi

Isi tiga hal ini di aplikasi Anda. API key diambil dari Dashboard › Integrasi › Sandbox.

**Pengaturan koneksi**

| Pengaturan | Nilai |
| --- | --- |
| Alamat | `https://api.coolpay.id/mcp` |
| Transport | Streamable HTTP |
| Header | `Authorization: Bearer <API_KEY_SANDBOX>` |

Cara pasangnya per aplikasi:

**Claude Code**

Jalankan perintah ini, lalu cek dengan `claude mcp list`.

**Terminal**

```shell
claude mcp add --transport http coolpay https://api.coolpay.id/mcp --header "Authorization: Bearer <API_KEY_SANDBOX>"
claude mcp list
```

**.mcp.json**

```json
{
  "mcpServers": {
    "coolpay": {
      "type": "http",
      "url": "https://api.coolpay.id/mcp",
      "headers": {
        "Authorization": "Bearer <API_KEY_SANDBOX>"
      }
    }
  }
}
```

**Claude Desktop**

Pasang Node.js 18 atau lebih baru, tambahkan ini ke `claude_desktop_config.json`, lalu buka ulang aplikasinya. Koneksi memakai `mcp-remote`, paket pihak ketiga.

```json
{
  "mcpServers": {
    "coolpay": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://api.coolpay.id/mcp",
        "--header",
        "Authorization:${COOLPAY_AUTH_HEADER}"
      ],
      "env": {
        "COOLPAY_AUTH_HEADER": "Bearer <API_KEY_SANDBOX>"
      }
    }
  }
}
```

Jangan beri spasi setelah titik dua di `Authorization:${COOLPAY_AUTH_HEADER}`.

**Cursor**

Tambahkan ke `~/.cursor/mcp.json`.

```json
{
  "mcpServers": {
    "coolpay": {
      "url": "https://api.coolpay.id/mcp",
      "headers": {
        "Authorization": "Bearer <API_KEY_SANDBOX>"
      }
    }
  }
}
```

**VS Code**

Buat `.vscode/mcp.json`. VS Code akan meminta API key saat server pertama dijalankan.

```json
{
  "inputs": [
    {
      "type": "promptString",
      "id": "coolpay-api-key",
      "description": "API key sandbox CoolPay",
      "password": true
    }
  ],
  "servers": {
    "coolpay": {
      "type": "http",
      "url": "https://api.coolpay.id/mcp",
      "headers": {
        "Authorization": "Bearer ${input:coolpay-api-key}"
      }
    }
  }
}
```

**n8n**

1. **Tambahkan tool** Di node AI Agent, tambahkan MCP Client Tool.
2. **Isi alamat** Isi Endpoint dengan `https://api.coolpay.id/mcp` dan pilih HTTP Streamable.
3. **Pasang API key** Pilih Bearer Auth, lalu isi API key sandbox.
4. **Pilih tool** Untuk bot pelanggan, ubah Tools to Include ke Selected dan pilih yang dibutuhkan saja.

**Claude API**

Isi `authorization_token` dengan API key saja, tanpa `Bearer`.

**Python**

```python
import os

import anthropic

client = anthropic.Anthropic()

response = client.beta.messages.create(
    model="claude-opus-5-5",
    max_tokens=16000,
    betas=["mcp-client-2025-11-20"],
    mcp_servers=[
        {
            "type": "url",
            "url": "https://api.coolpay.id/mcp",
            "name": "coolpay",
            # Isi dengan API key saja, tanpa "Bearer".
            "authorization_token": os.environ["COOLPAY_API_KEY"],
        }
    ],
    tools=[{"type": "mcp_toolset", "mcp_server_name": "coolpay"}],
    messages=[
        {"role": "user", "content": "Buatkan link pembayaran Rp 150.000 untuk pesanan INV-1001."}
    ],
)

for block in response.content:
    if block.type == "text":
        print(block.text)
```

**TypeScript**

```javascript
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic()

const response = await client.beta.messages.create({
  model: 'claude-opus-5-5',
  max_tokens: 16000,
  betas: ['mcp-client-2025-11-20'],
  mcp_servers: [
    {
      type: 'url',
      url: 'https://api.coolpay.id/mcp',
      name: 'coolpay',
      // Isi dengan API key saja, tanpa "Bearer".
      authorization_token: process.env.COOLPAY_API_KEY,
    },
  ],
  tools: [{ type: 'mcp_toolset', mcp_server_name: 'coolpay' }],
  messages: [{ role: 'user', content: 'Buatkan link pembayaran Rp 150.000 untuk pesanan INV-1001.' }],
})

for (const block of response.content) {
  if (block.type === 'text') console.log(block.text)
}
```

**Kode sendiri (MCP SDK)**

Pakai `@modelcontextprotocol/client` di Node.js 20 atau lebih baru. Simpan API key di `COOLPAY_API_KEY`.

```javascript
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

const client = new Client({ name: 'toko-saya', version: '1.0.0' });
await client.connect(
  new StreamableHTTPClientTransport(new URL('https://api.coolpay.id/mcp'), {
    requestInit: { headers: { Authorization: `Bearer ${process.env.COOLPAY_API_KEY}` } },
  }),
);

const { tools } = await client.listTools();
console.log(tools.map((tool) => tool.name));

const result = await client.callTool({
  name: 'create_payment_link',
  arguments: { title: 'Pesanan INV-1001', amount: 150000, idempotency_key: 'INV-1001' },
});
console.log(result.isError ?? false, result.structuredContent);

await client.close();
```

Untuk mengecek koneksi, jalankan perintah ini. Jawaban HTTP 200 berarti berhasil. Kalau bukan, cek [Kode error](https://coolpay.id/docs/error-codes.md).

```shell
curl -X POST https://api.coolpay.id/mcp \
  -H "Authorization: Bearer <API_KEY_SANDBOX>" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_payment_methods","arguments":{"group":"qris"}}}'
```

## 2. Tool yang tersedia

- `list_payment_methods` (Lihat metode pembayaran): Melihat metode pembayaran yang bisa dipakai akun ini sekarang, lengkap dengan kode metode, biaya, dan batas nominal. Pakai nilai `code` sebagai `method` di tool lain.
- `calculate_payment_fees` (Hitung biaya): Menghitung biaya dan dana yang diterima untuk satu nominal pesanan, per metode. Pelanggan selalu membayar persis nominal pesanan; biaya dipotong dari dana yang diterima.
- `create_payment_link` (Buat link pembayaran): Membuat satu link pembayaran dengan nominal tetap. Berikan `url` dari hasilnya ke pelanggan apa adanya; pelanggan memilih metode pembayaran di halaman itu. Simpan `id` untuk mengecek statusnya.
- `get_payment_link` (Cek link pembayaran): Melihat status satu link yang dibuat lewat API atau tool ini, dengan `id` dari hasil pembuatannya, termasuk jumlah pembayaran yang sudah masuk.
- `create_transaction` (Buat tagihan): Membuat satu tagihan virtual account atau QRIS dengan nominal tetap. Cara bayarnya ada di `instructions` pada hasil: nomor virtual account di `pay_code` atau isi QR di `qr_string`. Dengan `payment_type` `open`, hasilnya satu nomor virtual account yang bisa dibayar berkali-kali dengan nominal pilihan pelanggan.
- `get_transaction` (Cek status tagihan): Melihat status, nominal, dan biaya satu transaksi dengan `reference` dari CoolPay. Selama statusnya `PENDING`, hasilnya memuat cara bayar. Pesanan lunas hanya kalau `status` `PAID`.
- `list_transactions` (Lihat riwayat transaksi): Mencari transaksi dari yang terbaru dengan filter status, metode, nomor pesanan (`merchant_ref`), atau tanggal. Tanpa tanggal, hanya 31 hari terakhir. Pakai `status` `PENDING` untuk melihat tagihan yang belum dibayar. Kalau `has_more` bernilai `true`, kirim `next_cursor` sebagai `cursor` untuk halaman berikutnya.
- `close_open_payment` (Tutup VA nominal bebas): Menutup kode pembayaran terbuka supaya nomor virtual account itu berhenti menerima pembayaran. Tidak bisa dibuka lagi, dan pembayaran yang sudah masuk tidak berubah. Tagihan biasa dan link pembayaran tidak bisa ditutup dengan tool ini.

Isi yang dikirim sama dengan endpoint di kolom terakhir, dengan beberapa perbedaan:

- Pakai argumen `idempotency_key`, bukan header, untuk membuat link, membuat tagihan, dan menutup VA.
- `create_transaction` tidak menerima `callback_url`. Callback-nya selalu masuk ke URL callback akun.
- Sesi checkout tidak tersedia sebagai tool.
- Satu panggilan tool dihitung sebagai satu request API. Lihat [batas request](https://coolpay.id/docs/error-codes.md).

Kalau tool gagal, cek [Kode error](https://coolpay.id/docs/error-codes.md).

## 3. Jaga aksesnya

- Siapa pun yang memegang API key bisa memakai semua tool. Simpan di tempat rahasia, bukan di repositori atau prompt.
- Kalau bocor, buat ulang di Dashboard › Pengaturan › Keamanan › Akses API.
- Pesanan lunas hanya kalau `status` transaksinya `PAID`. Untuk memproses pesanan, tetap pakai [callback](https://coolpay.id/docs/callback.md).

Untuk chatbot pelanggan, beri hanya tool yang dibutuhkan, ambil harga dari sistem Anda, dan simpan `close_open_payment` untuk staf.
