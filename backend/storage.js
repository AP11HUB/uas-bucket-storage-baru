// backend/storage.js - Simulasi Cloud Storage Engine (State & LocalStorage)
const STORAGE_KEY = 'cloud_bucket_data';

const defaultBuckets = [
  {
    name: 'bucket-akademik',
    folders: [
      { path: 'Data_Mahasiswa' },
      { path: 'Data_Nilai' },
      { path: 'Kartu_Rencana_Studi' },
      { path: 'Transkrip_Nilai' }
    ],
    files: []
  },
  {
    name: 'bucket-dosen',
    folders: [
      { path: 'Data_Dosen' },
      { path: 'RPS' },
      { path: 'Materi_Pengajaran' }
    ],
    files: []
  },
  {
    name: 'bucket-materi',
    folders: [
      { path: 'Modul_Kuliah' },
      { path: 'Slide_Presentasi' },
      { path: 'Referensi' }
    ],
    files: []
  },
  {
    name: 'bucket-administrasi',
    folders: [
      { path: 'Surat_Menyurat' },
      { path: 'Keuangan' },
      { path: 'Inventaris' }
    ],
    files: []
  },
  {
    name: 'bucket-arsip',
    folders: [
      { path: 'Arsip_2025' },
      { path: 'Arsip_2026' },
      { path: 'SK_Akademik' }
    ],
    files: []
  }
];

function loadStorageState() {
  let state = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (!state || !Array.isArray(state.buckets) || state.buckets.length === 0) {
    state = {
      buckets: JSON.parse(JSON.stringify(defaultBuckets)),
      activeBucket: 'bucket-akademik',
      activeFolder: null
    };
  }
  state.buckets.forEach(b => {
    b.folders = (b.folders || []).map(f => typeof f === 'string' ? { path: f } : f);
    b.files = b.files || [];
  });
  return state;
}

function persistStorageState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
