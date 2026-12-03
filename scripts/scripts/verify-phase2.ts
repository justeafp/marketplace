import http from "http";

const urls = [
  "http://localhost:3000/keranjang",
  "http://localhost:3000/masuk",
  "http://localhost:3000/daftar",
  "http://localhost:3000/checkout", // Akan me-redirect ke /masuk (status 307/308/200)
];

function check(url: string): Promise<{ url: string; status: number }> {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      resolve({ url, status: res.statusCode || 0 });
    }).on("error", reject);
  });
}

async function main() {
  for (const u of urls) {
    const res = await check(u);
    console.log(`STATUS ${res.status}: ${res.url}`);
  }
}

main();
