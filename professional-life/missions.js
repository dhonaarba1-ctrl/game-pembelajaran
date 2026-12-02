const mix=a=>{const r=[...a];for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]];}return r;};
const choose=a=>a[Math.floor(Math.random()*a.length)];
const PROPS={mirror:'Cermin',soap:'Sabun',tooth:'Sikat gigi',comb:'Sisir',badge:'Tanda pengenal',door:'Pintu',calendar:'Kalender',phone:'Telepon',book:'Buku tamu',pen:'Pulpen',card:'Kartu pengunjung',sofa:'Sofa ruang tunggu',chair:'Kursi',water:'Air mineral',cup:'Cangkir',tray:'Nampan',laptop:'Komputer',folder:'Dokumen',lock:'Lemari arsip',projector:'Proyektor',nameplate:'Papan nama',glass:'Gelas',saucer:'Tatakan',tea:'Teh',coffee:'Kopi',juice:'Jus jeruk',kettle:'Teko',sugar:'Gula',bread:'Makanan ringan',napkin:'Serbet',fork:'Garpu utama',knife:'Pisau utama',spoon:'Sendok sup',butter:'Pisau mentega',dessert:'Sendok dessert',bell:'Sapa pelayan',plate:'Piring',bowl:'Mangkuk sup',clean:'Lap bersih',ticket:'Tiket antrean'};
const CLOTH={
navy:['Blazer navy dan kemeja putih',0,0x25465e],blue:['Kemeja biru dan celana bahan',0,0x98bfd0],cream:['Blazer krem dan kemeja polos',0,0xcdb496],apron:['Seragam restoran dan celemek',0,0x2e5360],casual:['Kaus bercetak dan celana santai',0,0x995867],
shoes:['Sepatu formal tertutup',1,0x202a2f],grip:['Sepatu tertutup antiselip',1,0x27373a],sandal:['Sandal terbuka',1,0x9b6953],staff:['Tanda pengenal petugas',2],portfolio:['Map portofolio',2],pin:['Kartu panitia',2]
};
const DRESS=[
['Resepsionis hotel','Standar hotel menggunakan blazer navy dan tanda pengenal staf.','navy','shoes','staff'],
['Pegawai kantor','Kantor memakai pakaian semi-formal biru dan kartu staf.','blue','shoes','staff'],
['Customer service','Unit layanan memakai blazer navy dan identitas staf.','navy','shoes','staff'],
['Pelayan restoran','Gunakan celemek dan alas kaki aman untuk lantai yang mungkin licin.','apron','grip','staff'],
['Sekretaris','Anda mendampingi tamu resmi dengan blazer navy dan kartu staf.','navy','shoes','staff'],
['Wawancara kerja','Undangan menetapkan blazer krem. Bawa portofolio.','cream','shoes','portfolio'],
['Panitia acara resmi','Panitia menggunakan blazer krem dan kartu kepanitiaan.','cream','shoes','pin'],
['Peserta rapat bisnis','Agenda resmi hari ini mensyaratkan blazer navy dan identitas staf.','navy','shoes','staff']
];
const POSE=[
['Berdiri saat menyambut','Seorang tamu baru memasuki ruangan.','stand'],
['Menunjukkan arah','Tamu menanyakan arah kursi dekat jendela.','guide'],
['Duduk sambil mendengarkan','Tamu ingin menyampaikan keluhan panjang.','sit'],
['Menyerahkan map','Map harus diberikan dalam posisi yang aman.','give']
];
const POSE_LABEL={stand:'Tegak dan rileks',guide:'Telapak tangan terbuka',sit:'Duduk stabil menghadap tamu',give:'Sodorkan map dengan stabil',slouch:'Membungkuk',point:'Menunjuk dengan telunjuk',phone:'Sibuk melihat ponsel',cross:'Menyilangkan tangan',walk:'Melangkah tenang'};
const turn=(line,a,b,why,reply='Baik, saya mengerti. Terima kasih.',bad='Saya masih membutuhkan bantuan yang lebih jelas.')=>({line,a,b,why,reply,bad});
const COMM=[
['Panggilan masuk','Pelanggan menelepon bagian administrasi.',[
turn('Halo, apakah ini bagian administrasi?','Selamat pagi. Administrasi, dengan saya. Ada yang dapat saya bantu?','Halo. Mau bicara dengan siapa?','Sebut unit dan sambut penelepon dengan jelas.'),
turn('Saya ingin berbicara dengan bagian jadwal.','Mohon izin menunggu sebentar, saya cek sambungannya.','Tunggu saja. Saya langsung sambungkan.','Minta izin sebelum menahan panggilan.','Baik, saya tunggu di sambungan ini.','Perlu saya tutup dan telepon lagi?'),
turn('Bila tidak terhubung, siapa yang akan menghubungi?','Saya catat kontak dan kebutuhan Anda untuk diteruskan.','Coba hubungi semua nomor di situs kami.','Catat pesan dan sepakati tindak lanjut.')]],
['Pengunjung administrasi','Pengunjung ingin memperbarui data seorang siswa.',[
turn('Saya ingin memperbarui data di bagian administrasi.','Selamat pagi. Boleh saya tahu kebutuhan Anda agar saya arahkan?','Silakan cari sendiri di lantai atas.','Pertanyaan terbuka membantu memahami kebutuhan.'),
turn('Perlu saya bacakan nomor pribadi saya di sini?','Mohon tunggu, saya arahkan ke tempat yang lebih privat.','Ya, bacakan semua data pribadi sekarang.','Gunakan tempat yang melindungi data pribadi.'),
turn('Apakah perubahan ini pasti selesai hari ini?','Saya cek status dan sampaikan perkiraan waktunya.','Pasti selesai hari ini, langsung saja.','Berikan estimasi yang telah diperiksa.')]],
['Email dan pesan kerja','Rekan membutuhkan dokumen yang memuat data pelanggan.',[
turn('Boleh saya kirim ke grup umum?','Gunakan saluran resmi dan petugas yang berwenang.','Kirimkan ke semua anggota agar cepat.','Batasi penerima dan cara pengiriman.'),
turn('Apa subjek email yang sesuai?','Verifikasi berkas pelanggan untuk unit layanan.','Halo, cek berkas sekarang juga.','Subjek harus menjelaskan keperluan pesan.'),
turn('Lampirannya belum saya lihat.','Saya periksa alamat dan lampiran lalu kirim ulang bila perlu.','Coba cek lagi. Saya yakin Anda keliru.','Periksa informasi dan tanggapi kritik dengan tenang.')]]
];
const QUEUE=[
['Pengunjung kebingungan',turn('Saya tidak tahu mulai dari mana.','Saya jelaskan berkas pertama dan arahkan ke loket.','Baca saja pengumuman di sana.','Berikan arahan singkat dan bisa diikuti.')],
['Pengunjung lanjut usia',turn('Adakah tempat duduk sambil menunggu?','Saya tunjukkan kursi yang mudah dijangkau.','Mohon berdiri hingga nomor dipanggil.','Sesuaikan layanan dengan kebutuhan akses.')],
['Keluhan layanan',turn('Saya menunggu lebih lama dari perkiraan.','Saya pahami. Izinkan saya memeriksa penyebab dan estimasinya.','Semua pelanggan juga menunggu.','Akui dampak dan verifikasi situasi.')],
['Pelanggan terburu-buru',turn('Saya perlu selesai dalam lima menit.','Saya cek estimasi dan pilihan sesuai aturan antrean.','Saya dahulukan Anda sebelum semua pelanggan.','Jaga keadilan dan jelaskan pilihan yang sah.')],
['Pelanggan pengguna kursi roda',turn('Loket terlalu tinggi bagi saya.','Bantuan atau posisi apa yang paling nyaman bagi Anda?','Saya geser kursi roda Anda ke loket sebelah.','Tanyakan pilihan sebelum membantu fisik.')],
['Keluhan berulang',turn('Ini keluhan kedua saya dan belum ditanggapi.','Saya dengarkan, cek catatan, lalu konfirmasi penanggung jawab.','Keluhan seperti itu bukan urusan saya.','Tetapkan tindak lanjut secara akuntabel.')]
];
const OFFICE=[
['Serahkan surat','Pimpinan ada di ruangan. Serahkan surat dan catat hasilnya.',['door','folder','calendar'],['phone','tray'],'Ketuk dan tunggu izin. Serahkan kepada penerima berwenang lalu catat.'],
['Berkas rahasia tertinggal','Berita acara rahasia tertinggal dan harus diamankan.',['folder','lock','phone'],['tray','glass'],'Kenali dokumen, amankan akses, dan laporkan ke atasan.'],
['Hari kerja dimulai','Siapkan prioritas sebelum menerima tamu.',['laptop','calendar','folder'],['ticket','glass'],'Siapkan perangkat, periksa jadwal, dan susun dokumen.'],
['Fasilitas kantor kembali digunakan','Pinjam peralatan dengan izin, lalu rapikan setelah tugas.',['phone','laptop','lock'],['soap'],'Hubungi penanggung jawab, gunakan fasilitas, dan kembalikan.']
];
const BIZ=[
['Wawancara kerja','Pewawancara meminta bukti keterampilan pelayanan.',[
turn('Ceritakan pengalaman menangani keluhan.','Saya jelaskan situasi, tindakan yang saya ambil, dan hasilnya.','Semua pelanggan saya selalu puas.','Gunakan contoh yang runtut dan spesifik.'),
turn('Apakah Anda memiliki pertanyaan?','Bagaimana standar pelatihan layanan di unit ini?','Boleh saya memotret catatan wawancaranya?','Pilih pertanyaan relevan dan jaga privasi.')]],
['Seminar dan dokumentasi','Anda bertugas dalam sebuah acara perusahaan.',[
turn('Bisa saya unggah foto semua peserta sekarang?','Periksa izin peserta dan ketentuan acara lebih dahulu.','Semua yang hadir otomatis menyetujui unggahan.','Periksa persetujuan dan aturan dokumentasi.'),
turn('Saya ingin bertanya di tengah presentasi.','Mohon gunakan kesempatan yang disediakan moderator.','Langsung potong pembicaraan agar lebih cepat.','Hormati alur serta waktu pembicara.')]],
['Pertemuan bisnis lintas budaya','Anda menemui mitra baru.',[
turn('Bolehkah saya memperkenalkan rekan saya?','Silakan sebutkan nama dan peran yang relevan.','Silakan ceritakan detail pribadinya agar lebih akrab.','Gunakan hanya informasi yang relevan.'),
turn('Saya lebih nyaman dengan sapaan Ibu Sari.','Baik, Ibu Sari. Terima kasih sudah menyampaikan.','Saya punya sapaan sendiri, ikuti saja.','Hormati pilihan sapaan dan batas pribadi.')]]
];
const seq=(title,prompt,order,extra,why)=>({type:'seq',title,prompt,order,extra,why});
const dia=([title,prompt,turns])=>({type:'talk',title,prompt,turns});
const dress=([title,prompt,...right])=>({type:'dress',title,prompt,right});
const pose=([title,prompt,right])=>({type:'pose',title,prompt,right});
const receptionist=kind=>({type:'guest',kind,title:'Tamu '+kind,prompt:'Verifikasi kebutuhan, catat kunjungan, layani ruang tunggu, dan tutup prosedur tamu.'});
const queue=guided=>({type:'queue',title:'Antrean pusat layanan',prompt:'Panggil pelanggan secara berurutan dan tangani kebutuhannya.',turns:(guided?QUEUE.slice(0,2):mix(QUEUE).slice(0,3)).map(([name,v])=>({...v,name}))});
const meeting=layout=>({type:'layout',layout,title:'Ruang rapat · '+layout,prompt:'Tata perlengkapan sebelum peserta memasuki ruang rapat.',
pairs:[['chair','Posisi peserta'],['nameplate','Depan kursi'],['folder','Meja peserta'],['projector','Menghadap layar'],['glass','Sisi minuman'],['pen','Samping dokumen']],extra:['phone','tray']});
const drink=(kind,slow)=>({type:'food',kind,slow,title:'Pesanan '+kind,prompt:'Pilih perlengkapan, tuang minuman, seimbangkan nampan, lalu sajikan.'});
const meal=(kind,short)=>({type:'meal',kind,short,title:'Jamuan · '+kind,prompt:'Siapkan meja, gunakan alat sesuai hidangan, dan akhiri layanan.'});
const CARE=[seq('Persiapan sebelum bekerja','Gunakan perlengkapan perawatan, lalu periksa penampilan.',['soap','tooth','comb','mirror'],['phone','folder'],'Jaga kebersihan tangan, gigi, rambut atau hijab, dan cek akhir.'),seq('Persiapan sebelum pelayanan','Rapikan penampilan, lalu kenakan identitas kerja.',['soap','comb','mirror','badge'],['laptop','tray'],'Periksa kebersihan dan tanda pengenal.')];
const RULES=[
 g=>dress(g?DRESS[0]:choose(DRESS.slice(1))),g=>CARE[g?0:1],g=>pose(g?POSE[0]:choose(POSE.slice(1))),
 g=>dia(g?COMM[0]:choose(COMM.slice(1))),g=>receptionist(g?'terjadwal':choose(['tanpa janji','penting','terjadwal'])),g=>queue(g),
 g=>seq(...(g?OFFICE[0]:choose(OFFICE.slice(1)))),g=>meeting(g?'U':choose(['U','Konferensi','Kelas'])),
 g=>drink(g?'air mineral':choose(['teh','kopi','jus jeruk']),g),g=>drink(g?'teh':choose(['air mineral','jus jeruk','kopi','teh']),g),
 g=>meal(g?'ayam':choose(['ayam','ikan','sapi halal']),g),g=>dia(g?BIZ[0]:choose(BIZ.slice(1)))
];
const DAY=[
['06.00','Bangun dan bersiap',1,()=>CARE[0]],['06.15','Memilih pakaian kerja',0,()=>dress(DRESS[1])],
['06.25','Memeriksa di cermin',1,()=>seq('Cek akhir','Periksa penampilan lalu pakai tanda pengenal.',['mirror','badge'],['phone'],'Cek seluruh penampilan dan pastikan identitas mudah dibaca.')],
['07.00','Berangkat kerja',6,()=>seq('Berangkat ke kantor','Periksa jam dan akses sebelum berangkat.',['calendar','badge','door'],['tray'],'Siapkan identitas dan waktu perjalanan.')],
['07.40','Memasuki kantor',6,()=>seq('Masuk kantor','Akses ruang kerja sesuai prosedur.',['badge','door'],['glass'],'Gunakan identitas kerja sebelum masuk.')],
['07.45','Menyapa rekan',2,()=>pose(POSE[0])],['07.50','Menyiapkan tempat kerja',6,()=>seq(...OFFICE[2])],
['08.10','Menerima telepon',3,()=>dia(COMM[0])],['08.35','Menyambut tamu',2,()=>pose(POSE[1])],
['08.40','Mengisi buku tamu',4,()=>receptionist(choose(['terjadwal','tanpa janji']))],['09.15','Melayani antrean',5,()=>queue(false)],
['10.10','Menangani keluhan',5,()=>({type:'talk',title:'Keluhan belum tuntas',prompt:'Pengunjung kembali meminta tindak lanjut.',turns:[QUEUE[5][1],QUEUE[2][1]]})],
['10.45','Menyiapkan ruang rapat',7,()=>meeting(choose(['U','Konferensi']))],['11.00','Menyiapkan minuman',8,()=>drink(choose(['teh','kopi']),true)],
['11.20','Menyajikan pesanan',9,()=>({...drink('air mineral',true),spill:true})],['12.00','Mengikuti pertemuan bisnis',11,()=>dia(BIZ[2])],
['12.45','Menghadiri jamuan',10,()=>meal(choose(['ayam','ikan','sapi halal']),false)],
['14.30','Menyelesaikan pekerjaan',6,()=>({type:'talk',title:'Sepakati hasil pekerjaan',prompt:'Pimpinan meminta revisi ringkasan.',turns:[turn('Apakah ringkasan bisa diperbaiki sebelum pulang?','Baik, saya konfirmasi bagian yang harus direvisi dan tenggatnya.','Saya ubah semua tanpa memeriksa bagian yang dimaksud.','Konfirmasi prioritas, lingkup, dan tenggat.')]})],
['15.30','Merapikan meja',6,()=>seq(...OFFICE[1])],['16.00','Berpamitan dan pulang',11,()=>({type:'talk',title:'Tutup hari kerja',prompt:'Rekan masih bertugas di loket.',turns:[turn('Adakah tindak lanjut untuk saya?','Ini ringkasan tugas tertunda. Terima kasih, saya pamit.','Saya pulang dulu. Catatannya entah di mana.','Serahkan tindak lanjut dan berpamitan.')]})]
];
const MEAL_STEPS=[
['napkin','Persiapan','Bentangkan serbet di pangkuan.','piring','plate'],
['butter','Roti dan mentega','Olesi satu potong roti.','roti','bread'],
['spoon','Sup pembuka','Hidangan pembuka baru tiba.','mangkuk sup','bowl'],
['knife','Hidangan utama','Potong satu suapan hidangan utama.','hidangan utama','mainmeal'],
['fork','Hidangan utama','Ambil satu potongan hidangan.','hidangan utama','mainmeal'],
['dessert','Hidangan penutup','Pelayan menyajikan puding.','puding','dessert'],
['glass','Minuman','Ambil gelas dengan stabil.','air minum','glass'],
['plate','Jeda makan','Rapikan peralatan di atas piring.','tempat alat','plate'],
['bell','Tagihan','Minta bantuan pelayan dengan sopan.','meja','plate']
];
