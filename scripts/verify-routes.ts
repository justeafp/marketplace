import http from "http";

const urls = [
  "http://localhost:3000/",
  "http://localhost:3000/produk",
  "http://localhost:3000/produk?q=bayam",
  "http://localhost:3000/produk?kategori=sayur-daun",
  "http://localhost:3000/produk/bayam-hijau-segar",
  "http://localhost:3000/paket",
  "http://localhost:3000/paket/paket-sayur-bening-segar",
  "http://localhost:3000/api/search/suggest?q=bayam",
];

function check(url: string): Promise<{ url: string; status: number; length: number; bodyPreview: string }> {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        resolve({
          url,
          status: res.statusCode || 0,
          length: data.length,
          bodyPreview: data.slice(0, 150),
        });
      });
    }).on("error", reject);
  });
}

async function main() {
  let allOk = true;
  for (const u of urls) {
    try {
      const res = await check(u);
      console.log(`STATUS ${res.status}: ${res.url} (${res.length} bytes)`);
      if (res.status !== 200) allOk = false;
    } catch (e) {
      console.error(`FAILED ${u}:`, e);
      allOk = false;
    }
  }

  if (allOk) {
    console.log("Semua rute Fase 1 berhasil diuji dan merespons HTTP 200.");
  } else {
    process.exit(1);
  }
}

main();
