// frontend/app.js - Logika Antarmuka, Nested Folder, Upload, Hapus & Pencarian
let state = loadStorageState();

function saveState() {
  persistStorageState(state);
  renderAll();
}

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getParentPath(folderPath) {
  if (!folderPath || !folderPath.includes('/')) return null;
  return folderPath.split('/').slice(0, -1).join('/');
}

function getFolderBaseName(folderPath) {
  const parts = folderPath.split('/');
  return parts[parts.length - 1];
}

function openModal(id) {
  if (id === 'modalFolder') {
    if (!state.activeBucket) return alert('Pilih bucket terlebih dahulu!');
    const loc = state.activeFolder ? `${state.activeBucket}/${state.activeFolder}/` : `${state.activeBucket}/`;
    document.getElementById('modalFolderLocation').innerText = loc;
  }
  document.getElementById(id).classList.remove('hidden');
  document.getElementById(id).classList.add('flex');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
  document.getElementById(id).classList.remove('flex');
}

function createBucket() {
  const name = document.getElementById('inputBucketName').value.trim().toLowerCase().replace(/\s+/g, '-');
  if (!name) return alert('Nama bucket tidak boleh kosong!');
  if (state.buckets.some(b => b.name === name)) return alert('Nama bucket sudah ada!');
  state.buckets.push({ name, folders: [], files: [] });
  state.activeBucket = name;
  state.activeFolder = null;
  document.getElementById('inputBucketName').value = '';
  closeModal('modalBucket');
  saveState();
}

function deleteCurrentBucket() {
  if (!state.activeBucket) return;
  if (!confirm(`Yakin ingin menghapus bucket "${state.activeBucket}" beserta seluruh isinya?`)) return;
  state.buckets = state.buckets.filter(b => b.name !== state.activeBucket);
  state.activeBucket = state.buckets.length ? state.buckets[0].name : null;
  state.activeFolder = null;
  saveState();
}

function selectBucket(name) {
  state.activeBucket = name;
  state.activeFolder = null;
  document.getElementById('searchInput').value = '';
  saveState();
}

function selectFolder(folderPath) {
  state.activeFolder = folderPath;
  document.getElementById('searchInput').value = '';
  saveState();
}

function createFolder() {
  if (!state.activeBucket) return alert('Pilih bucket terlebih dahulu!');
  const rawName = document.getElementById('inputFolderName').value.trim().replace(/[\/\\]+/g, '_').replace(/\s+/g, '_');
  if (!rawName) return alert('Nama folder tidak boleh kosong!');

  const bucket = state.buckets.find(b => b.name === state.activeBucket);
  const newPath = state.activeFolder ? `${state.activeFolder}/${rawName}` : rawName;

  if (bucket.folders.some(f => f.path === newPath)) {
    return alert('Folder dengan nama tersebut sudah ada di lokasi ini!');
  }

  bucket.folders.push({ path: newPath });
  document.getElementById('inputFolderName').value = '';
  closeModal('modalFolder');
  saveState();
}

function deleteFolder(event, bucketName, folderPath) {
  event.stopPropagation();
  const targetBucket = state.buckets.find(b => b.name === bucketName);
  if (!targetBucket) return;

  const folderName = getFolderBaseName(folderPath);
  if (!confirm(`Yakin ingin menghapus folder "${folderName}" beserta subfolder dan file di dalamnya?`)) return;

  targetBucket.folders = targetBucket.folders.filter(
    f => f.path !== folderPath && !f.path.startsWith(`${folderPath}/`)
  );
  targetBucket.files = targetBucket.files.filter(
    f => f.folder !== folderPath && !f.folder.startsWith(`${folderPath}/`)
  );

  if (
    state.activeBucket === bucketName &&
    state.activeFolder &&
    (state.activeFolder === folderPath || state.activeFolder.startsWith(`${folderPath}/`))
  ) {
    state.activeFolder = getParentPath(folderPath);
  }

  saveState();
}

function handleFiles(fileList) {
  if (!state.activeBucket) return alert('Pilih bucket terlebih dahulu!');
  const allowed = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png'];
  const bucket = state.buckets.find(b => b.name === state.activeBucket);

  Array.from(fileList).forEach(file => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!allowed.includes(ext)) {
      alert(`Format file ${file.name} tidak didukung! Gunakan PDF, DOCX, XLSX, atau JPG.`);
      return;
    }
    bucket.files.push({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: ext.toUpperCase(),
      folder: state.activeFolder || 'root',
      uploadedAt: new Date().toLocaleString('id-ID')
    });
  });
  document.getElementById('fileInput').value = '';
  saveState();
}

function deleteFileFromBucket(bucketName, id) {
  const targetBucket = state.buckets.find(b => b.name === bucketName);
  if (!targetBucket) return;
  targetBucket.files = targetBucket.files.filter(f => f.id !== id);
  saveState();
}

function countFolderItems(bucket, folderPath) {
  const childFoldersCount = bucket.folders.filter(f => getParentPath(f.path) === folderPath).length;
  const directFilesCount = bucket.files.filter(f => f.folder === folderPath).length;
  return childFoldersCount + directFilesCount;
}

function renderAll() {
  const bucketList = document.getElementById('bucketList');
  bucketList.innerHTML = '';
  let totalBytes = 0;

  state.buckets.forEach(b => {
    const bucketBytes = b.files.reduce((acc, f) => acc + (f.size || 0), 0);
    totalBytes += bucketBytes;
    const isActive = b.name === state.activeBucket;

    bucketList.innerHTML += `
      <li onclick="selectBucket('${b.name}')"
        class="flex items-center justify-between px-3 py-2 rounded-md cursor-pointer transition ${isActive ? 'bg-[#e6f2ed] text-[#136f50] font-semibold' : 'text-gray-700 hover:bg-gray-200/60'}">
        <span class="truncate">${b.name}</span>
        <span class="text-xs text-gray-500">${b.files.length}</span>
      </li>
    `;
  });

  document.getElementById('storageSummary').innerText =
    `Total terpakai: ${formatBytes(totalBytes)} di ${state.buckets.length} bucket`;

  renderContent();
}

function renderContent() {
  const bucket = state.buckets.find(b => b.name === state.activeBucket);
  const breadcrumb = document.getElementById('breadcrumb');
  const dropTarget = document.getElementById('dropTargetText');
  const contentArea = document.getElementById('contentArea');
  const keyword = document.getElementById('searchInput').value.trim().toLowerCase();

  if (keyword) {
    breadcrumb.innerHTML = `<span>Hasil Pencarian: "${keyword}"</span>`;
    dropTarget.innerText = bucket
      ? (state.activeFolder ? `${bucket.name}/${state.activeFolder}/` : `${bucket.name}/`)
      : '-';

    const matchedFolders = [];
    const matchedFiles = [];

    state.buckets.forEach(b => {
      b.folders.forEach(fld => {
        const baseName = getFolderBaseName(fld.path);
        if (baseName.toLowerCase().includes(keyword) || fld.path.toLowerCase().includes(keyword)) {
          const parent = getParentPath(fld.path);
          matchedFolders.push({
            name: baseName,
            path: fld.path,
            bucketName: b.name,
            lokasi: parent ? `${b.name}/${parent}/` : `${b.name}/`,
            itemCount: countFolderItems(b, fld.path)
          });
        }
      });

      b.files.forEach(f => {
        if (f.name.toLowerCase().includes(keyword)) {
          matchedFiles.push({
            ...f,
            bucketName: b.name
          });
        }
      });
    });

    const totalResults = matchedFolders.length + matchedFiles.length;

    if (totalResults === 0) {
      contentArea.innerHTML = `<div class="h-full flex items-center justify-center text-sm text-gray-400">Tidak ditemukan folder atau file dengan kata kunci "${keyword}".</div>`;
      return;
    }

    let html = `<div class="text-xs text-gray-500 mb-3">Ditemukan <strong>${totalResults}</strong> hasil (${matchedFolders.length} folder, ${matchedFiles.length} file) untuk kata kunci "<strong>${keyword}</strong>":</div>`;
    html += `<div class="space-y-2">`;

    matchedFolders.forEach(fld => {
      html += `
        <div onclick="selectBucket('${fld.bucketName}'); setTimeout(() => selectFolder('${fld.path}'), 0);"
          class="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-md hover:border-[#136f50] cursor-pointer transition">
          <div class="flex items-center gap-3 min-w-0">
            <span class="text-amber-500 text-lg">📁</span>
            <div class="truncate">
              <p class="text-sm font-medium text-gray-800 truncate">${fld.name}</p>
              <p class="text-xs text-gray-400">Folder • Lokasi: <strong>${fld.lokasi}</strong></p>
            </div>
          </div>
          <div class="flex items-center gap-3 ml-3">
            <span class="text-xs text-gray-500">${fld.itemCount} item</span>
            <button onclick="deleteFolder(event, '${fld.bucketName}', '${fld.path}')" class="text-xs text-red-500 hover:underline">Hapus</button>
          </div>
        </div>
      `;
    });

    matchedFiles.forEach(f => {
      const lokasi = f.folder === 'root' ? `${f.bucketName}/` : `${f.bucketName}/${f.folder}/`;
      html += `
        <div class="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-md">
          <div class="flex items-center gap-3 min-w-0">
            <span class="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-50 text-[#136f50] border border-emerald-200">${f.type}</span>
            <div class="truncate">
              <p class="text-sm font-medium text-gray-800 truncate">${f.name}</p>
              <p class="text-xs text-gray-400">
                ${formatBytes(f.size)} • ${f.uploadedAt} • Lokasi: <strong>${lokasi}</strong>
              </p>
            </div>
          </div>
          <button onclick="deleteFileFromBucket('${f.bucketName}', ${f.id})" class="text-xs text-red-500 hover:underline ml-3">Hapus</button>
        </div>
      `;
    });

    html += `</div>`;
    contentArea.innerHTML = html;
    return;
  }

  if (!bucket) {
    breadcrumb.innerHTML = `<span>Tidak ada bucket aktif</span>`;
    dropTarget.innerText = '-';
    contentArea.innerHTML = `<div class="h-full flex items-center justify-center text-sm text-gray-400">Silakan buat bucket baru di panel kiri.</div>`;
    return;
  }

  if (state.activeFolder) {
    const parts = state.activeFolder.split('/');
    let bcHtml = `<button onclick="selectFolder(null)" class="hover:underline">${bucket.name}</button>`;
    let accPath = '';
    parts.forEach((part, idx) => {
      accPath = idx === 0 ? part : `${accPath}/${part}`;
      bcHtml += `<span class="text-gray-400">/</span>`;
      if (idx === parts.length - 1) {
        bcHtml += `<span>${part}</span>`;
      } else {
        bcHtml += `<button onclick="selectFolder('${accPath}')" class="hover:underline">${part}</button>`;
      }
    });
    breadcrumb.innerHTML = bcHtml;
    dropTarget.innerText = `${bucket.name}/${state.activeFolder}/`;
  } else {
    breadcrumb.innerHTML = `<span>${bucket.name}</span>`;
    dropTarget.innerText = `${bucket.name}/`;
  }

  const currentParent = state.activeFolder || null;
  const foldersToShow = bucket.folders.filter(f => getParentPath(f.path) === currentParent);
  const currentLocation = state.activeFolder || 'root';
  const filesToShow = bucket.files.filter(f => f.folder === currentLocation);

  if (foldersToShow.length === 0 && filesToShow.length === 0) {
    contentArea.innerHTML = `<div class="h-full flex items-center justify-center text-sm text-gray-400">Folder ini kosong. Unggah file atau buat folder baru.</div>`;
    return;
  }

  let html = `<div class="space-y-2">`;

  foldersToShow.forEach(fld => {
    const count = countFolderItems(bucket, fld.path);
    const displayName = getFolderBaseName(fld.path);
    html += `
      <div onclick="selectFolder('${fld.path}')"
        class="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-md hover:border-[#136f50] cursor-pointer transition">
        <div class="flex items-center gap-3">
          <span class="text-amber-500 text-lg">📁</span>
          <span class="text-sm font-medium text-gray-800">${displayName}</span>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-xs text-gray-400">${count} item</span>
          <button onclick="deleteFolder(event, '${bucket.name}', '${fld.path}')" class="text-xs text-red-500 hover:underline">Hapus</button>
        </div>
      </div>
    `;
  });

  filesToShow.forEach(f => {
    html += renderFileRow(f, false);
  });

  html += `</div>`;
  contentArea.innerHTML = html;
}

function renderFileRow(f, showPath) {
  return `
    <div class="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-md">
      <div class="flex items-center gap-3 min-w-0">
        <span class="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-50 text-[#136f50] border border-emerald-200">${f.type}</span>
        <div class="truncate">
          <p class="text-sm font-medium text-gray-800 truncate">${f.name}</p>
          <p class="text-xs text-gray-400">
            ${formatBytes(f.size)} • ${f.uploadedAt} ${showPath ? `• Lokasi: ${f.folder === 'root' ? '/' : f.folder}` : ''}
          </p>
        </div>
      </div>
      <button onclick="deleteFileFromBucket('${state.activeBucket}', ${f.id})" class="text-xs text-red-500 hover:underline ml-3">Hapus</button>
    </div>
  `;
}

const dropZone = document.getElementById('dropZone');
['dragenter', 'dragover'].forEach(evt => {
  dropZone.addEventListener(evt, e => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });
});
['dragleave', 'drop'].forEach(evt => {
  dropZone.addEventListener(evt, e => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
  });
});
dropZone.addEventListener('drop', e => {
  handleFiles(e.dataTransfer.files);
});

renderAll();
