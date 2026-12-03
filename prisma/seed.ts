import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Memulai seeding data rensth...");

  // Hapus data lama jika ada
  await prisma.review.deleteMany();
  await prisma.bundleItem.deleteMany();
  await prisma.bundle.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.sellerProfile.deleteMany();
  await prisma.user.deleteMany();

  // 1. Kategori (8 Kategori)
  const categoriesData = [
    { name: "Sayur Daun", slug: "sayur-daun", description: "Bayam, kangkung, sawi, dan daun segar dari kebun lokal" },
    { name: "Sayur Buah & Umbi", slug: "sayur-buah-umbi", description: "Wortel, kentang, tomat, dan umbi kaya nutrisi" },
    { name: "Buah Segar", slug: "buah-segar", description: "Buah tropis lokal pilihan petik matang pohon" },
    { name: "Bumbu & Rempah", slug: "bumbu-rempah", description: "Bawang, cabai, jahe, dan rempah aromatik dapur" },
    { name: "Jamur Segar", slug: "jamur-segar", description: "Jamur tiram, kancing, kuping segar kaya serat" },
    { name: "Tahu, Tempe & Olahan", slug: "tahu-tempe-olahan", description: "Olahan kedelai kuning dan putih tradisional" },
    { name: "Beras & Biji-bijian", slug: "beras-biji-bijian", description: "Beras pulen lokal dan aneka kacang-kacangan" },
    { name: "Herbal & Daun Aromatik", slug: "herbal-aromatik", description: "Sereh, kemangi, dan daun bumbu dapur" },
  ];

  const categories = await Promise.all(
    categoriesData.map((cat) => prisma.category.create({ data: cat }))
  );
  const catMap = new Map(categories.map((c) => [c.slug, c.id]));

  // 2. Petani / Penjual Lokal (10 Petani)
  const sellersData = [
    { name: "Pak Supardi", email: "supardi.tani@rensth.local", farmName: "Kebun Berkah Surabaya", location: "Surabaya, Jawa Timur" },
    { name: "Bu Nurhayati", email: "nurhayati.kebun@rensth.local", farmName: "Kelompok Tani Subur Surabaya", location: "Surabaya, Jawa Timur" },
    { name: "Kang Asep", email: "asep.hidroponik@rensth.local", farmName: "Kebun Hijau Cisarua", location: "Cisarua, Bogor" },
    { name: "Pak Wayan", email: "wayan.kebun@rensth.local", farmName: "Tani Sejahtera Cipanas", location: "Cipanas, Cianjur" },
    { name: "Ibu Sri Rahayu", email: "sri.rahayu@rensth.local", farmName: "Bumi Makmur Sukabumi", location: "Cisaat, Sukabumi" },
    { name: "Pak Joko Susilo", email: "joko.susilo@rensth.local", farmName: "Tani Mandiri Boyolali", location: "Selo, Boyolali" },
    { name: "Kang Dedi Mulyadi", email: "dedi.kebun@rensth.local", farmName: "Kebun Parahyangan", location: "Surabaya, Jawa Timur" },
    { name: "Bu Dewi Sartika", email: "dewi.kebun@rensth.local", farmName: "Agro Lestari Batu", location: "Bumiaji, Kota Batu" },
    { name: "Pak Hendra Wijaya", email: "hendra.buah@rensth.local", farmName: "Kebun Buah Malang", location: "Poncokusumo, Malang" },
    { name: "Pak Rudi Hartono", email: "rudi.rempah@rensth.local", farmName: "Sentra Rempah Kulon Progo", location: "Samigaluh, Kulon Progo" },
  ];

  const sellers = [];
  for (const s of sellersData) {
    const user = await prisma.user.create({
      data: {
        name: s.name,
        email: s.email,
        role: "SELLER",
        sellerProfile: {
          create: {
            farmName: s.farmName,
            location: s.location,
            verified: true,
          },
        },
      },
      include: { sellerProfile: true },
    });
    if (user.sellerProfile) {
      sellers.push(user.sellerProfile);
    }
  }

  // Waktu WIB hari ini untuk panen hari ini
  const todayWIB = new Date();
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);

  // 3. 60+ Produk Segar Nyata Indonesia
  interface RawProduct {
    name: string;
    slug: string;
    catSlug: string;
    sellerIdx: number;
    harvestedAt: Date;
    storageInfo: string;
    isPromo?: boolean;
    promoPercent?: number;
    description: string;
    variants: Array<{
      unit: string;
      unitWeight: number;
      price: number;
      stock: number;
      isDefault?: boolean;
    }>;
  }

  const rawProducts: RawProduct[] = [
    // Sayur Daun (10 produk)
    {
      name: "Bayam Hijau Segar",
      slug: "bayam-hijau-segar",
      catSlug: "sayur-daun",
      sellerIdx: 0,
      harvestedAt: todayWIB,
      storageInfo: "Simpan di kulkas terbungkus kertas atau wadah kedap, tahan 2-3 hari.",
      description: "Bayam hijau petik pagi langsung dari kebun di sekitar Surabaya, bebas layu dan akar bersih.",
      variants: [
        { unit: "ikat", unitWeight: 250, price: 4500, stock: 45, isDefault: true },
        { unit: "pack", unitWeight: 500, price: 8500, stock: 20 },
      ],
    },
    {
      name: "Bayam Merah",
      slug: "bayam-merah",
      catSlug: "sayur-daun",
      sellerIdx: 0,
      harvestedAt: todayWIB,
      storageInfo: "Bungkus rapat dengan tisu dapur kering di lemari pendingin, tahan 2 hari.",
      description: "Bayam merah kaya antioksidan dan zat besi, daun lembut cocok untuk sayur bening.",
      variants: [
        { unit: "ikat", unitWeight: 250, price: 5500, stock: 30, isDefault: true },
      ],
    },
    {
      name: "Kangkung Akar",
      slug: "kangkung-akar",
      catSlug: "sayur-daun",
      sellerIdx: 1,
      harvestedAt: todayWIB,
      storageInfo: "Jangan dicuci sebelum disimpan di wadah kering, tahan hingga 3 hari.",
      description: "Kangkung air segar batang renyah dengan daun hijau pekat.",
      variants: [
        { unit: "ikat", unitWeight: 300, price: 4000, stock: 50, isDefault: true },
        { unit: "kg", unitWeight: 1000, price: 12000, stock: 15 },
      ],
    },
    {
      name: "Sawi Hijau Caisim",
      slug: "sawi-hijau-caisim",
      catSlug: "sayur-daun",
      sellerIdx: 1,
      harvestedAt: todayWIB,
      storageInfo: "Simpan dalam kantong berlubang di laci sayur kulkas.",
      isPromo: true,
      promoPercent: 15,
      description: "Caisim segar renyah pas untuk olahan tumisan, sup, dan pelengkap mie.",
      variants: [
        { unit: "pack", unitWeight: 250, price: 5000, stock: 40, isDefault: true },
        { unit: "kg", unitWeight: 1000, price: 17000, stock: 18 },
      ],
    },
    {
      name: "Pakcoy Manis",
      slug: "pakcoy-manis",
      catSlug: "sayur-daun",
      sellerIdx: 2,
      harvestedAt: todayWIB,
      storageInfo: "Bungkus dengan kertas koran atau kertas cokelat di suhu kulkas.",
      description: "Pakcoy hidroponik batang tebal dan tidak berserat, rasa segar.",
      variants: [
        { unit: "pack", unitWeight: 250, price: 7500, stock: 35, isDefault: true },
        { unit: "pack", unitWeight: 500, price: 14000, stock: 22 },
      ],
    },
    {
      name: "Selada Keriting Hijau",
      slug: "selada-keriting-hijau",
      catSlug: "sayur-daun",
      sellerIdx: 2,
      harvestedAt: todayWIB,
      storageInfo: "Alasi wadah plastik dengan tisu kering, simpan di kulkas chiller.",
      description: "Selada hidroponik daun keriting renyah, cocok untuk lalapan dan salad segar.",
      variants: [
        { unit: "pack", unitWeight: 200, price: 8000, stock: 25, isDefault: true },
      ],
    },
    {
      name: "Daun Singkong Muda",
      slug: "daun-singkong-muda",
      catSlug: "sayur-daun",
      sellerIdx: 3,
      harvestedAt: yesterday,
      storageInfo: "Simpan di tempat sejuk atau kulkas, rebus sebelum diolah gulai.",
      description: "Pucuk daun singkong muda pilihan, cepat empuk saat direbus dan tidak pahit.",
      variants: [
        { unit: "ikat", unitWeight: 250, price: 3500, stock: 30, isDefault: true },
      ],
    },
    {
      name: "Daun Katuk Segar",
      slug: "daun-katuk-segar",
      catSlug: "sayur-daun",
      sellerIdx: 3,
      harvestedAt: yesterday,
      storageInfo: "Petik daunnya dan simpan di kotak kedap udara kulkas.",
      description: "Daun katuk segar petik kebun, cocok untuk sayur bening.",
      variants: [
        { unit: "ikat", unitWeight: 200, price: 5000, stock: 20, isDefault: true },
      ],
    },
    {
      name: "Sawi Putih",
      slug: "sawi-putih",
      catSlug: "sayur-daun",
      sellerIdx: 4,
      harvestedAt: yesterday,
      storageInfo: "Bungkus plastik wrap utuh di chiller, tahan hingga 7-10 hari.",
      description: "Sawi putih padat dari perkebunan Cipanas, renyah manis untuk tumisan atau capcay.",
      variants: [
        { unit: "pack", unitWeight: 500, price: 9000, stock: 28, isDefault: true },
        { unit: "kg", unitWeight: 1000, price: 16000, stock: 15 },
      ],
    },
    {
      name: "Kale Keriting Hidroponik",
      slug: "kale-keriting-hidroponik",
      catSlug: "sayur-daun",
      sellerIdx: 2,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan di kantong zip lock dengan tisu kering di kulkas bawah.",
      description: "Superfood kale segar dari kebun Cisarua, kaya vitamin K dan serat tinggi.",
      variants: [
        { unit: "pack", unitWeight: 150, price: 15000, stock: 0, isDefault: true }, // Out of stock contoh
      ],
    },

    // Sayur Buah & Umbi (10 produk)
    {
      name: "Wortel Berastagi Lokal",
      slug: "wortel-berastagi-lokal",
      catSlug: "sayur-buah-umbi",
      sellerIdx: 5,
      harvestedAt: yesterday,
      storageInfo: "Potong pangkal daun, simpan di laci kulkas tanpa dicuci basah.",
      isPromo: true,
      promoPercent: 20,
      description: "Wortel lokal rasa manis gurih, tekstur padat renyah cocok untuk sop dan jus.",
      variants: [
        { unit: "pack", unitWeight: 500, price: 9500, stock: 40, isDefault: true },
        { unit: "kg", unitWeight: 1000, price: 17500, stock: 30 },
      ],
    },
    {
      name: "Kentang Dieng Super",
      slug: "kentang-dieng-super",
      catSlug: "sayur-buah-umbi",
      sellerIdx: 5,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan di tempat gelap, kering, dan berventilasi baik pada suhu ruang.",
      description: "Kentang kuning Dieng berkadar air rendah, empuk dan pulen saat digoreng.",
      variants: [
        { unit: "pack", unitWeight: 500, price: 11000, stock: 35, isDefault: true },
        { unit: "kg", unitWeight: 1000, price: 21000, stock: 25 },
      ],
    },
    {
      name: "Tomat Mawar Surabaya",
      slug: "tomat-mawar-surabaya",
      catSlug: "sayur-buah-umbi",
      sellerIdx: 0,
      harvestedAt: todayWIB,
      storageInfo: "Simpan di suhu ruang terhindar sinar matahari langsung agar aroma terjaga.",
      description: "Tomat merah ranum segar petik pagi hari, rasa asam manis seimbang untuk sambal.",
      variants: [
        { unit: "pack", unitWeight: 500, price: 8000, stock: 50, isDefault: true },
        { unit: "kg", unitWeight: 1000, price: 15000, stock: 20 },
      ],
    },
    {
      name: "Terong Ungu",
      slug: "terong-ungu",
      catSlug: "sayur-buah-umbi",
      sellerIdx: 4,
      harvestedAt: todayWIB,
      storageInfo: "Simpan di kulkas chiller terbungkus kertas tahan hingga 4 hari.",
      description: "Terong ungu kulit mengkilap daging empuk manis, nikmat dibakar atau balado.",
      variants: [
        { unit: "pack", unitWeight: 500, price: 7000, stock: 30, isDefault: true },
      ],
    },
    {
      name: "Jagung Manis Kupas",
      slug: "jagung-manis-kupas",
      catSlug: "sayur-buah-umbi",
      sellerIdx: 6,
      harvestedAt: todayWIB,
      storageInfo: "Simpan dalam wadah tertutup di lemari pendingin, tahan 3 hari.",
      description: "Jagung manis pipil padat, bulir penuh rasa gurih manis.",
      variants: [
        { unit: "pack", unitWeight: 500, price: 10000, stock: 25, isDefault: true },
      ],
    },
    {
      name: "Labu Siam Acar",
      slug: "labu-siam-acar",
      catSlug: "sayur-buah-umbi",
      sellerIdx: 6,
      harvestedAt: yesterday,
      storageInfo: "Simpan di suhu ruang sejuk atau kulkas.",
      description: "Labu siam muda ukuran sedang, getah sedikit dan renyah untuk lalapan atau sayur lodeh.",
      variants: [
        { unit: "pack", unitWeight: 500, price: 6500, stock: 40, isDefault: true },
      ],
    },
    {
      name: "Buncis Baby Kenia",
      slug: "buncis-baby-kenia",
      catSlug: "sayur-buah-umbi",
      sellerIdx: 0,
      harvestedAt: todayWIB,
      storageInfo: "Simpan di kantong plastik berpori di laci sayuran.",
      description: "Buncis baby renyah tanpa serat keras saat ditumis bawang putih.",
      variants: [
        { unit: "pack", unitWeight: 250, price: 8500, stock: 35, isDefault: true },
      ],
    },
    {
      name: "Mentimun Lalap",
      slug: "mentimun-lalap",
      catSlug: "sayur-buah-umbi",
      sellerIdx: 4,
      harvestedAt: todayWIB,
      storageInfo: "Simpan di laci bawah kulkas suhu 10 derajat Celcius.",
      description: "Mentimun renyah manis kadar air tinggi, menyegarkan untuk pendamping lauk.",
      variants: [
        { unit: "pack", unitWeight: 500, price: 6000, stock: 45, isDefault: true },
        { unit: "kg", unitWeight: 1000, price: 11000, stock: 20 },
      ],
    },
    {
      name: "Ubi Cilembu Madu",
      slug: "ubi-cilembu-madu",
      catSlug: "sayur-buah-umbi",
      sellerIdx: 4,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan di tempat kering suhu ruang, jangan disimpan di kulkas mentah.",
      description: "Ubi asli Sumedang, menghasilkan tekstur lembut manis saat dipanggang.",
      variants: [
        { unit: "kg", unitWeight: 1000, price: 18000, stock: 30, isDefault: true },
      ],
    },
    {
      name: "Kembang Kol Segar",
      slug: "kembang-kol-segar",
      catSlug: "sayur-buah-umbi",
      sellerIdx: 1,
      harvestedAt: yesterday,
      storageInfo: "Bungkus plastik wrap di kulkas, tahan 5 hari.",
      description: "Kembang kol putih bersih bebas ulat, padat dan renyah untuk hidangan sup.",
      variants: [
        { unit: "pack", unitWeight: 500, price: 13000, stock: 20, isDefault: true },
      ],
    },

    // Buah Segar (8 produk)
    {
      name: "Pisang Cavendish Lokal",
      slug: "pisang-cavendish-lokal",
      catSlug: "buah-segar",
      sellerIdx: 8,
      harvestedAt: yesterday,
      storageInfo: "Simpan di suhu ruang terbuka, jangan disimpan dalam kulkas saat belum matang.",
      isPromo: true,
      promoPercent: 10,
      description: "Pisang cavendish mulus manis legit dari perkebunan Malang.",
      variants: [
        { unit: "pack", unitWeight: 800, price: 16500, stock: 25, isDefault: true },
        { unit: "kg", unitWeight: 1000, price: 20000, stock: 20 },
      ],
    },
    {
      name: "Alpukat Mentega Jumbo",
      slug: "alpukat-mentega-jumbo",
      catSlug: "buah-segar",
      sellerIdx: 8,
      harvestedAt: twoDaysAgo,
      storageInfo: "Peram di suhu ruang hingga empuk, baru pindahkan ke kulkas jika sudah matang.",
      description: "Alpukat berdaging tebal kuning mentega, gurih creamy tanpa serat kasar.",
      variants: [
        { unit: "pack", unitWeight: 500, price: 22000, stock: 30, isDefault: true },
        { unit: "kg", unitWeight: 1000, price: 40000, stock: 15 },
      ],
    },
    {
      name: "Pepaya California Manis",
      slug: "pepaya-california-manis",
      catSlug: "buah-segar",
      sellerIdx: 7,
      harvestedAt: yesterday,
      storageInfo: "Simpan di kulkas setelah dipotong, tutup dengan plastik wrap.",
      description: "Pepaya oranye merah manis segar, daging padat dan kaya enzim pencernaan.",
      variants: [
        { unit: "pack", unitWeight: 1200, price: 18000, stock: 20, isDefault: true },
      ],
    },
    {
      name: "Jeruk Siem Pontianak",
      slug: "jeruk-siem-pontianak",
      catSlug: "buah-segar",
      sellerIdx: 8,
      harvestedAt: yesterday,
      storageInfo: "Tahan 5 hari di suhu ruang, tahan 2 minggu di kulkas.",
      description: "Jeruk berkulit tipis air melimpah, rasa manis segar pas untuk perasan murni.",
      variants: [
        { unit: "kg", unitWeight: 1000, price: 24000, stock: 35, isDefault: true },
      ],
    },
    {
      name: "Semangka Merah Non Biji",
      slug: "semangka-merah-non-biji",
      catSlug: "buah-segar",
      sellerIdx: 7,
      harvestedAt: yesterday,
      storageInfo: "Simpan buah utuh di suhu ruang, potong dan dinginkan sebelum disajikan.",
      description: "Semangka manis kaya cairan penghilang dahaga, praktis tanpa biji.",
      variants: [
        { unit: "pack", unitWeight: 2000, price: 28000, stock: 15, isDefault: true },
      ],
    },
    {
      name: "Melon Sky Rocket",
      slug: "melon-sky-rocket",
      catSlug: "buah-segar",
      sellerIdx: 7,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan di suhu ruang sebelum dibelah, simpan di wadah rapat kulkas setelahnya.",
      description: "Daging melon hijau pucat dengan aroma harum semerbak dan rasa manis renyah.",
      variants: [
        { unit: "pack", unitWeight: 1500, price: 29000, stock: 12, isDefault: true },
      ],
    },
    {
      name: "Mangga Harum Manis",
      slug: "mangga-harum-manis",
      catSlug: "buah-segar",
      sellerIdx: 8,
      harvestedAt: yesterday,
      storageInfo: "Simpan di suhu ruang sampai wangi harum merebak.",
      description: "Mangga petik tua matang pohon Probolinggo, rasa manis legit legit khas nusantara.",
      variants: [
        { unit: "kg", unitWeight: 1000, price: 32000, stock: 18, isDefault: true },
      ],
    },
    {
      name: "Nanas Madu Pemalang",
      slug: "nanas-madu-pemalang",
      catSlug: "buah-segar",
      sellerIdx: 7,
      harvestedAt: yesterday,
      storageInfo: "Simpan di suhu ruang 2 hari atau kupas simpan di wadah tertutup kulkas.",
      description: "Nanas madu manis tanpa rasa gatal di lidah, aroma wangi tajam menyegarkan.",
      variants: [
        { unit: "pack", unitWeight: 800, price: 15000, stock: 22, isDefault: true },
      ],
    },

    // Bumbu & Rempah (8 produk)
    {
      name: "Bawang Merah Brebes",
      slug: "bawang-merah-brebes",
      catSlug: "bumbu-rempah",
      sellerIdx: 9,
      harvestedAt: twoDaysAgo,
      storageInfo: "Gantung atau simpan di wadah terbuka dengan sirkulasi udara baik.",
      description: "Bawang merah Brebes kadar air pas, aroma wangi gurih kuat saat ditumis.",
      variants: [
        { unit: "pack", unitWeight: 250, price: 12500, stock: 50, isDefault: true },
        { unit: "pack", unitWeight: 500, price: 24000, stock: 40 },
        { unit: "kg", unitWeight: 1000, price: 46000, stock: 25 },
      ],
    },
    {
      name: "Bawang Putih Kating",
      slug: "bawang-putih-kating",
      catSlug: "bumbu-rempah",
      sellerIdx: 9,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan di tempat kering dan sejuk, hindari kantong plastik tertutup.",
      description: "Bawang kating siung padat, aroma lebih wangi dan tajam dibanding bawang biasa.",
      variants: [
        { unit: "pack", unitWeight: 250, price: 14000, stock: 45, isDefault: true },
        { unit: "pack", unitWeight: 500, price: 27000, stock: 30 },
      ],
    },
    {
      name: "Cabai Rawit Merah Domba",
      slug: "cabai-rawit-merah-domba",
      catSlug: "bumbu-rempah",
      sellerIdx: 9,
      harvestedAt: todayWIB,
      storageInfo: "Petik tangkainya, alasi wadah dengan tisu kering di kulkas, tahan 2 minggu.",
      isPromo: true,
      promoPercent: 12,
      description: "Cabai rawit oranye-merah segar pedas mantap, tidak mudah busuk.",
      variants: [
        { unit: "pack", unitWeight: 150, price: 13500, stock: 40, isDefault: true },
        { unit: "pack", unitWeight: 250, price: 22000, stock: 30 },
      ],
    },
    {
      name: "Cabai Merah Keriting",
      slug: "cabai-merah-keriting",
      catSlug: "bumbu-rempah",
      sellerIdx: 9,
      harvestedAt: todayWIB,
      storageInfo: "Simpan di kotak kedap udara berlapis kertas kering di chiller.",
      description: "Cabai merah ramping panjang warna menyala untuk pelengkap bumbu balado.",
      variants: [
        { unit: "pack", unitWeight: 250, price: 16000, stock: 35, isDefault: true },
        { unit: "pack", unitWeight: 500, price: 30000, stock: 20 },
      ],
    },
    {
      name: "Jahe Merah Segar",
      slug: "jahe-merah-segar",
      catSlug: "bumbu-rempah",
      sellerIdx: 9,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan di tempat berventilasi atau simpan di kulkas.",
      description: "Jahe merah rimpang tua pedas hangat, cocok untuk wedang rempah dan obat herbal.",
      variants: [
        { unit: "pack", unitWeight: 250, price: 11000, stock: 30, isDefault: true },
      ],
    },
    {
      name: "Kunyit Empu Kuning",
      slug: "kunyit-empu-kuning",
      catSlug: "bumbu-rempah",
      sellerIdx: 9,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan di wadah kering berventilasi suhu ruang.",
      description: "Kunyit tua rimpang padat segar untuk pewarna bumbu masakan.",
      variants: [
        { unit: "pack", unitWeight: 250, price: 7000, stock: 35, isDefault: true },
      ],
    },
    {
      name: "Lengkuas Muda",
      slug: "lengkuas-muda",
      catSlug: "bumbu-rempah",
      sellerIdx: 9,
      harvestedAt: yesterday,
      storageInfo: "Bungkus plastik di kulkas agar tidak cepat mengering dan mengeras.",
      description: "Lengkuas muda harum mudah dipotong dan digeprek, pelekat rasa masakan gulai.",
      variants: [
        { unit: "pack", unitWeight: 250, price: 6500, stock: 25, isDefault: true },
      ],
    },
    {
      name: "Kemiri Bulat Kupas",
      slug: "kemiri-bulat-kupas",
      catSlug: "bumbu-rempah",
      sellerIdx: 9,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan di toples kaca tertutup rapat di suhu sejuk.",
      description: "Kemiri kupas putih utuh, bikin kuah masakan gurih kental.",
      variants: [
        { unit: "pack", unitWeight: 200, price: 12000, stock: 40, isDefault: true },
      ],
    },

    // Jamur Segar (5 produk)
    {
      name: "Jamur Tiram Putih",
      slug: "jamur-tiram-putih",
      catSlug: "jamur-segar",
      sellerIdx: 3,
      harvestedAt: todayWIB,
      storageInfo: "Bungkus dengan kertas di kulkas, jangan kena tetesan air langsung.",
      description: "Jamur tiram budidaya Cipanas, payung tebal kenyal nikmat digoreng krispi.",
      variants: [
        { unit: "pack", unitWeight: 250, price: 7500, stock: 40, isDefault: true },
        { unit: "pack", unitWeight: 500, price: 14000, stock: 20 },
      ],
    },
    {
      name: "Jamur Kancing Champignon",
      slug: "jamur-kancing-champignon",
      catSlug: "jamur-segar",
      sellerIdx: 2,
      harvestedAt: yesterday,
      storageInfo: "Simpan dalam kantong kertas di laci pendingin kulkas.",
      description: "Jamur kancing bulat padat mulus, cocok untuk tumis mentega atau saus steak.",
      variants: [
        { unit: "pack", unitWeight: 250, price: 16500, stock: 25, isDefault: true },
      ],
    },
    {
      name: "Jamur Kuping Basah",
      slug: "jamur-kuping-basah",
      catSlug: "jamur-segar",
      sellerIdx: 3,
      harvestedAt: todayWIB,
      storageInfo: "Rendam di air bersih dingin atau simpan di kulkas wadah rapat.",
      description: "Jamur kuping hitam kenyal renyah, tekstur unik untuk hidangan sup kimlo.",
      variants: [
        { unit: "pack", unitWeight: 200, price: 8000, stock: 30, isDefault: true },
      ],
    },
    {
      name: "Jamur Enoki Segar",
      slug: "jamur-enoki-segar",
      catSlug: "jamur-segar",
      sellerIdx: 2,
      harvestedAt: yesterday,
      storageInfo: "Simpan utuh dalam bungkus kemasan aslinya di kulkas chiller.",
      description: "Jamur enoki putih bersih, renyah gurih untuk olahan shabu-shabu dan telur dadar.",
      variants: [
        { unit: "pack", unitWeight: 100, price: 6500, stock: 40, isDefault: true },
      ],
    },
    {
      name: "Jamur Shimeji Cokelat",
      slug: "jamur-shimeji-cokelat",
      catSlug: "jamur-segar",
      sellerIdx: 2,
      harvestedAt: yesterday,
      storageInfo: "Simpan dalam lemari es chiller pada kemasan rapat.",
      description: "Jamur shimeji cokelat dengan tekstur kenyal tidak lembek, cocok untuk tumisan dan sup.",
      variants: [
        { unit: "pack", unitWeight: 150, price: 14500, stock: 15, isDefault: true },
      ],
    },

    // Tahu, Tempe & Olahan (5 produk)
    {
      name: "Tempe Tradisional Daun Pisang",
      slug: "tempe-tradisional-daun-pisang",
      catSlug: "tahu-tempe-olahan",
      sellerIdx: 5,
      harvestedAt: todayWIB,
      storageInfo: "Simpan di suhu ruang 1 hari atau simpan di kulkas hingga 3 hari.",
      description: "Tempe kedelai dibungkus daun pisang dengan aroma khas fermentasi, tekstur padat.",
      variants: [
        { unit: "pack", unitWeight: 350, price: 6000, stock: 50, isDefault: true },
      ],
    },
    {
      name: "Tahu Putih Sutra Lembut",
      slug: "tahu-putih-sutra-lembut",
      catSlug: "tahu-tempe-olahan",
      sellerIdx: 5,
      harvestedAt: todayWIB,
      storageInfo: "Ganti air rendaman setiap hari dan simpan selalu di dalam kulkas.",
      description: "Tahu putih tekstur sangat lembut, cocok untuk sup, tumis, atau digoreng tepung.",
      variants: [
        { unit: "pack", unitWeight: 500, price: 8500, stock: 35, isDefault: true },
      ],
    },
    {
      name: "Tahu Kuning Surabaya Asli",
      slug: "tahu-kuning-surabaya-asli",
      catSlug: "tahu-tempe-olahan",
      sellerIdx: 0,
      harvestedAt: todayWIB,
      storageInfo: "Simpan terendam air matang bersih di lemari es.",
      description: "Tahu kuning diberi warna dengan kunyit, rasa gurih pas digoreng langsung.",
      variants: [
        { unit: "pack", unitWeight: 450, price: 9000, stock: 30, isDefault: true },
      ],
    },
    {
      name: "Tahu Pong Renyah",
      slug: "tahu-pong-renyah",
      catSlug: "tahu-tempe-olahan",
      sellerIdx: 5,
      harvestedAt: yesterday,
      storageInfo: "Simpan dalam wadah kering di kulkas, tahan 4 hari.",
      description: "Tahu berkulit renyah kopong tengahnya, cocok untuk tahu isi sayur atau gejrot.",
      variants: [
        { unit: "pack", unitWeight: 300, price: 7500, stock: 25, isDefault: true },
      ],
    },
    {
      name: "Tahu Bakso Sapi Segar",
      slug: "tahu-bakso-sapi-segar",
      catSlug: "tahu-tempe-olahan",
      sellerIdx: 5,
      harvestedAt: yesterday,
      storageInfo: "Simpan beku di freezer tahan 1 bulan atau kulkas 3 hari.",
      description: "Tahu isi adonan daging sapi murni padat, lezat dikukus atau digoreng tepung.",
      variants: [
        { unit: "pack", unitWeight: 400, price: 25000, stock: 20, isDefault: true },
      ],
    },

    // Beras & Biji-bijian (5 produk)
    {
      name: "Beras Pandan Wangi Cianjur",
      slug: "beras-pandan-wangi-cianjur",
      catSlug: "beras-biji-bijian",
      sellerIdx: 3,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan di tempat beras rapat kedap udara dan terhindar kutu.",
      description: "Beras lokal asli Cianjur, butiran bulat lonjong dengan aroma pandan harum dan tekstur pulen.",
      variants: [
        { unit: "kg", unitWeight: 2500, price: 42000, stock: 30, isDefault: true },
        { unit: "kg", unitWeight: 5000, price: 82000, stock: 20 },
      ],
    },
    {
      name: "Beras Merah Boyolali",
      slug: "beras-merah-boyolali",
      catSlug: "beras-biji-bijian",
      sellerIdx: 5,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan dalam toples rapat di area sejuk kering.",
      description: "Beras merah tinggi serat dan indeks glikemik rendah, tetap pulen saat dimasak.",
      variants: [
        { unit: "kg", unitWeight: 1000, price: 24000, stock: 25, isDefault: true },
        { unit: "kg", unitWeight: 2000, price: 46000, stock: 15 },
      ],
    },
    {
      name: "Kacang Hijau Kupas",
      slug: "kacang-hijau-kupas",
      catSlug: "beras-biji-bijian",
      sellerIdx: 9,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan di toples kaca kedap udara pada suhu ruang.",
      description: "Kacang hijau kualitas super, cepat empuk saat direbus untuk bubur sehat.",
      variants: [
        { unit: "pack", unitWeight: 500, price: 16000, stock: 30, isDefault: true },
      ],
    },
    {
      name: "Kacang Tanah Kupas Bersih",
      slug: "kacang-tanah-kupas-bersih",
      catSlug: "beras-biji-bijian",
      sellerIdx: 9,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan di wadah kedap udara kering agar tidak berjamur.",
      description: "Kacang tanah butir utuh tanpa kulit ari, bersih siap sangrai atau bumbu pecel.",
      variants: [
        { unit: "pack", unitWeight: 500, price: 18500, stock: 25, isDefault: true },
      ],
    },
    {
      name: "Kacang Merah Basah Segar",
      slug: "kacang-merah-basah-segar",
      catSlug: "beras-biji-bijian",
      sellerIdx: 1,
      harvestedAt: yesterday,
      storageInfo: "Simpan dalam kantong plastik di laci sayur kulkas.",
      description: "Kacang merah segar kupas, empuk manis untuk hidangan sayur asam dan sup daging.",
      variants: [
        { unit: "pack", unitWeight: 250, price: 11000, stock: 20, isDefault: true },
      ],
    },

    // Herbal & Daun Aromatik (9 produk)
    {
      name: "Sereh Dapur Wangi",
      slug: "sereh-dapur-wangi",
      catSlug: "herbal-aromatik",
      sellerIdx: 0,
      harvestedAt: todayWIB,
      storageInfo: "Potong daun atasnya, bungkus batang dengan plastik di kulkas.",
      description: "Batang sereh segar bonggol putih tebal, aroma minyak atsiri wangi semerbak.",
      variants: [
        { unit: "ikat", unitWeight: 200, price: 4000, stock: 40, isDefault: true },
      ],
    },
    {
      name: "Daun Kemangi Petik",
      slug: "daun-kemangi-petik",
      catSlug: "herbal-aromatik",
      sellerIdx: 1,
      harvestedAt: todayWIB,
      storageInfo: "Tegakkan tangkai di gelas berisi sedikit air di suhu ruang, jangan di kulkas.",
      description: "Daun kemangi segar aroma harum tajam, pelengkap lalapan dan pepes ikan.",
      variants: [
        { unit: "ikat", unitWeight: 100, price: 3000, stock: 45, isDefault: true },
      ],
    },
    {
      name: "Daun Jeruk Purut Segar",
      slug: "daun-jeruk-purut-segar",
      catSlug: "herbal-aromatik",
      sellerIdx: 0,
      harvestedAt: todayWIB,
      storageInfo: "Simpan di freezer dalam wadah tertutup agar aromanya awet berbulan-bulan.",
      description: "Daun jeruk purut hijau tua harum tajam, penyegar aroma kuah soto dan rendang.",
      variants: [
        { unit: "pack", unitWeight: 50, price: 4500, stock: 35, isDefault: true },
      ],
    },
    {
      name: "Daun Salam Kering Petik",
      slug: "daun-salam-kering-petik",
      catSlug: "herbal-aromatik",
      sellerIdx: 9,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan di toples kedap udara suhu ruang.",
      description: "Daun salam pilihan dengan wangi khas masakan nusantara.",
      variants: [
        { unit: "pack", unitWeight: 50, price: 3500, stock: 40, isDefault: true },
      ],
    },
    {
      name: "Daun Bawang Prei",
      slug: "daun-bawang-prei",
      catSlug: "herbal-aromatik",
      sellerIdx: 0,
      harvestedAt: todayWIB,
      storageInfo: "Bungkus dengan kertas di kulkas, jangan basahi sebelum disimpan.",
      description: "Daun bawang batang putih kokoh dan daun hijau segar, gurih renyah untuk sup.",
      variants: [
        { unit: "ikat", unitWeight: 200, price: 6000, stock: 35, isDefault: true },
      ],
    },
    {
      name: "Daun Seledri Batang",
      slug: "daun-seledri-batang",
      catSlug: "herbal-aromatik",
      sellerIdx: 1,
      harvestedAt: todayWIB,
      storageInfo: "Simpan di kulkas terbungkus aluminium foil atau kertas kering.",
      description: "Seledri aroma wangi tajam khas Ciwidey, daun rimbun hijau segar.",
      variants: [
        { unit: "ikat", unitWeight: 150, price: 5000, stock: 30, isDefault: true },
      ],
    },
    {
      name: "Jeruk Nipis Peras",
      slug: "jeruk-nipis-peras",
      catSlug: "herbal-aromatik",
      sellerIdx: 9,
      harvestedAt: yesterday,
      storageInfo: "Simpan dalam kantong tertutup di lemari pendingin.",
      description: "Jeruk nipis kulit tipis air berlimpah, asam segar untuk penetral amis dan minuman.",
      variants: [
        { unit: "pack", unitWeight: 250, price: 6000, stock: 40, isDefault: true },
        { unit: "kg", unitWeight: 1000, price: 21000, stock: 20 },
      ],
    },
    {
      name: "Kencur Wangi",
      slug: "kencur-wangi",
      catSlug: "herbal-aromatik",
      sellerIdx: 9,
      harvestedAt: twoDaysAgo,
      storageInfo: "Simpan di tempat berventilasi baik suhu ruang.",
      description: "Kencur rimpang padat aroma wangi semerbak, bahan utama bumbu seblak dan pecel.",
      variants: [
        { unit: "pack", unitWeight: 200, price: 8000, stock: 30, isDefault: true },
      ],
    },
    {
      name: "Daun Pandan Wangi",
      slug: "daun-pandan-wangi",
      catSlug: "herbal-aromatik",
      sellerIdx: 0,
      harvestedAt: todayWIB,
      storageInfo: "Bungkus dengan tisu lembap di laci bawah kulkas.",
      description: "Daun pandan hijau segar aroma wangi pekat untuk pewangi nasi dan aneka kolak.",
      variants: [
        { unit: "ikat", unitWeight: 100, price: 3500, stock: 35, isDefault: true },
      ],
    },
  ];

  console.log(`Menyimpan ${rawProducts.length} produk...`);

  // User pembeli untuk review dummy realistis
  const reviewer = await prisma.user.create({
    data: {
      name: "Rina Kusuma",
      email: "rina.kusuma@rensth.local",
      role: "CUSTOMER",
    },
  });

  const createdProducts = [];
  for (const item of rawProducts) {
    const catId = catMap.get(item.catSlug);
    if (!catId) continue;
    const seller = sellers[item.sellerIdx % sellers.length];

    const prod = await prisma.product.create({
      data: {
        name: item.name,
        slug: item.slug,
        description: item.description,
        categoryId: catId,
        sellerId: seller.id,
        imageUrl: `/images/placeholders/${item.slug}.svg`,
        harvestedAt: item.harvestedAt,
        storageInfo: item.storageInfo,
        isPromo: item.isPromo ?? false,
        promoPercent: item.promoPercent ?? 0,
        variants: {
          create: item.variants.map((v) => ({
            unit: v.unit,
            unitWeight: v.unitWeight,
            price: v.price,
            stock: v.stock,
            isDefault: v.isDefault ?? false,
          })),
        },
        reviews: {
          create: [
            {
              userId: reviewer.id,
              rating: 5,
              comment: "Bahan sangat segar saat sampai di rumah, daun hijau tanpa layu dan akar bersih.",
            },
          ],
        },
      },
    });
    createdProducts.push(prod);
  }

  // 4. Paket Hemat (5 Paket)
  const bayam = createdProducts.find((p) => p.slug === "bayam-hijau-segar");
  const wortel = createdProducts.find((p) => p.slug === "wortel-berastagi-lokal");
  const jagung = createdProducts.find((p) => p.slug === "jagung-manis-kupas");
  const tempe = createdProducts.find((p) => p.slug === "tempe-tradisional-daun-pisang");
  const kangkung = createdProducts.find((p) => p.slug === "kangkung-akar");
  const cabaiRawit = createdProducts.find((p) => p.slug === "cabai-rawit-merah-domba");
  const bawangMerah = createdProducts.find((p) => p.slug === "bawang-merah-brebes");
  const tomat = createdProducts.find((p) => p.slug === "tomat-mawar-surabaya");
  const kentang = createdProducts.find((p) => p.slug === "kentang-dieng-super");
  const kembangKol = createdProducts.find((p) => p.slug === "kembang-kol-segar");
  const pisang = createdProducts.find((p) => p.slug === "pisang-cavendish-lokal");
  const alpukat = createdProducts.find((p) => p.slug === "alpukat-mentega-jumbo");
  const semangka = createdProducts.find((p) => p.slug === "semangka-merah-non-biji");

  const bundlesData = [
    {
      name: "Paket Sayur Bening Segar",
      slug: "paket-sayur-bening-segar",
      description: "Kombo lengkap memasak sayur bening segar untuk 3-4 porsi keluarga.",
      price: 18000,
      originalPrice: 22000,
      imageUrl: "/images/placeholders/paket-sayur-bening-segar.svg",
      items: [
        { productId: bayam?.id, quantity: 1, unitLabel: "1 ikat Bayam Hijau" },
        { productId: jagung?.id, quantity: 1, unitLabel: "1 pack Jagung Manis" },
        { productId: tempe?.id, quantity: 1, unitLabel: "1 pack Tempe Daun" },
      ],
    },
    {
      name: "Paket Tumis Kangkung Sambal Terasi",
      slug: "paket-tumis-kangkung-sambal-terasi",
      description: "Kombinasi kangkung akar renyah dengan cabai dan bumbu dapur lengkap.",
      price: 26000,
      originalPrice: 31000,
      imageUrl: "/images/placeholders/paket-tumis-kangkung-sambal-terasi.svg",
      items: [
        { productId: kangkung?.id, quantity: 2, unitLabel: "2 ikat Kangkung Akar" },
        { productId: cabaiRawit?.id, quantity: 1, unitLabel: "1 pack Cabai Rawit Merah" },
        { productId: bawangMerah?.id, quantity: 1, unitLabel: "1 pack Bawang Merah 250gr" },
        { productId: tomat?.id, quantity: 1, unitLabel: "1 pack Tomat Mawar" },
      ],
    },
    {
      name: "Paket Sop Sehat Komplit",
      slug: "paket-sop-sehat-komplit",
      description: "Bahan sup kaya serat dan kalium dari petani dataran tinggi.",
      price: 29000,
      originalPrice: 35000,
      imageUrl: "/images/placeholders/paket-sop-sehat-komplit.svg",
      items: [
        { productId: wortel?.id, quantity: 1, unitLabel: "1 pack Wortel Berastagi 500gr" },
        { productId: kentang?.id, quantity: 1, unitLabel: "1 pack Kentang Dieng 500gr" },
        { productId: kembangKol?.id, quantity: 1, unitLabel: "1 pack Kembang Kol" },
      ],
    },
    {
      name: "Paket Bumbu Dapur Dasar",
      slug: "paket-bumbu-dapur-dasar",
      description: "Stok esensial bumbu masak harian: bawang merah, cabai rawit, dan tomat segar.",
      price: 38000,
      originalPrice: 45000,
      imageUrl: "/images/placeholders/paket-bumbu-dapur-dasar.svg",
      items: [
        { productId: bawangMerah?.id, quantity: 1, unitLabel: "1 pack Bawang Merah 500gr" },
        { productId: cabaiRawit?.id, quantity: 1, unitLabel: "1 pack Cabai Rawit 250gr" },
        { productId: tomat?.id, quantity: 1, unitLabel: "1 pack Tomat 500gr" },
      ],
    },
    {
      name: "Paket Buah Meja Segar",
      slug: "paket-buah-meja-segar",
      description: "Pilihan buah tropis segar manis kaya vitamin untuk camilan sehat di meja makan.",
      price: 59000,
      originalPrice: 70000,
      imageUrl: "/images/placeholders/paket-buah-meja-segar.svg",
      items: [
        { productId: pisang?.id, quantity: 1, unitLabel: "1 pack Pisang Cavendish 800gr" },
        { productId: alpukat?.id, quantity: 1, unitLabel: "1 pack Alpukat Mentega 500gr" },
        { productId: semangka?.id, quantity: 1, unitLabel: "1 pack Semangka Merah Non Biji" },
      ],
    },
  ];

  for (const b of bundlesData) {
    const validItems = b.items.filter((it) => it.productId);
    await prisma.bundle.create({
      data: {
        name: b.name,
        slug: b.slug,
        description: b.description,
        price: b.price,
        originalPrice: b.originalPrice,
        imageUrl: b.imageUrl,
        isAvailable: true,
        items: {
          create: validItems.map((it) => ({
            productId: it.productId!,
            quantity: it.quantity,
            unitLabel: it.unitLabel,
          })),
        },
      },
    });
  }

  console.log("Seeding data rensth selesai dengan sukses.");
}

main()
  .catch((e) => {
    console.error("Gagal melakukan seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
