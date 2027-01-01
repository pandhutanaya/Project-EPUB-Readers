
  const el = (id) => document.getElementById(id);

  let buku;
  let tampilan;
  let kunciBuku;
  let posisiSekarang;

  // localStorage bisa gagal kalau browser memblokirnya
  function ambilData(kunci) {
    try {
      return JSON.parse(localStorage.getItem(kunci));
    } catch (error) {
      return null;
    }
  }

  function simpanData(kunci, nilai) {
    try {
      localStorage.setItem(kunci, JSON.stringify(nilai));
    } catch (error) {
      // Abaikan kalau penyimpanan diblokir browser
    }
  }

  function perbaruiTema() {
    const sedangGelap = document.body.classList.contains('dark');

    if (tampilan) {
      tampilan.themes.override('color', sedangGelap ? '#ddd' : '#222');
      tampilan.themes.override('background', sedangGelap ? '#181818' : '#fff');
    }
  }

  function buatTombol(wadah, teks, tujuan) {
    const tombol = document.createElement('button');
    tombol.textContent = teks;
    tombol.onclick = function () {
      tampilan.display(tujuan);
    };
    wadah.appendChild(tombol);
  }

  function tampilkanDaftarIsi(items, level = 0) {
    items.forEach(function (item) {
      const indent = '\u00a0\u00a0'.repeat(level);
      buatTombol(el('toc'), indent + item.label.trim(), item.href);

      if (item.subitems) {
        tampilkanDaftarIsi(item.subitems, level + 1);
      }
    });
  }

  function tampilkanBookmark() {
    const daftar = ambilData(kunciBuku + ':bm') || [];
    const wadahBookmark = el('daftar');

    if (daftar.length === 0) {
      wadahBookmark.textContent = 'Belum ada bookmark.';
      return;
    }

    wadahBookmark.textContent = '';
    daftar.forEach(function (cfi, nomor) {
      buatTombol(wadahBookmark, 'Bookmark ' + (nomor + 1), cfi);
    });
  }

  el('file').onchange = async function (event) {
    const file = event.target.files[0];
    if (!file) return;

    if (buku) {
      buku.destroy();
    }

    el('viewer').textContent = '';
    kunciBuku = 'epub:' + file.name + ':' + file.size;

    // file dibaca langsung dari komputer, tidak dikirim ke server
    buku = ePub(await file.arrayBuffer());
    tampilan = buku.renderTo('viewer', {
      width: '100%',
      height: '100%'
    });

    tampilan.on('relocated', function (lokasi) {
      posisiSekarang = lokasi.start.cfi;
      simpanData(kunciBuku, posisiSekarang);
    });

    perbaruiTema();
    await tampilan.display(ambilData(kunciBuku) || undefined);

    el('toc').textContent = '';
    const navigasi = await buku.loaded.navigation;
    tampilkanDaftarIsi(navigasi.toc);
    tampilkanBookmark();
  };

  el('menu').onclick = function () {
    el('panel').classList.toggle('tutup');

    if (tampilan) {
      tampilan.resize(
        el('viewer').clientWidth,
        el('viewer').clientHeight
      );
    }
  };

  el('prev').onclick = function () {
    if (tampilan) tampilan.prev();
  };

  el('next').onclick = function () {
    if (tampilan) tampilan.next();
  };

  el('gelap').onclick = function () {
    document.body.classList.toggle('dark');
    perbaruiTema();
  };

  el('simpan').onclick = function () {
    if (!posisiSekarang) return;

    const daftar = ambilData(kunciBuku + ':bm') || [];
    if (!daftar.includes(posisiSekarang)) {
      daftar.push(posisiSekarang);
    }

    simpanData(kunciBuku + ':bm', daftar);
    tampilkanBookmark();
  };

  el('reset').onclick = function () {
    if (!kunciBuku) return;

    const yakin = confirm('Hapus posisi dan bookmark buku ini?');
    if (!yakin) return;

    try {
      localStorage.removeItem(kunciBuku);
      localStorage.removeItem(kunciBuku + ':bm');
    } catch (error) {
      // Kalau localStorage diblokir, halaman tetap bisa dibuka ulang
    }

    location.reload();
  };
