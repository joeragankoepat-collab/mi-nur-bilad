// ============================================================================
// BACKEND GOOGLE APPS SCRIPT UNTUK ABSENSI GURU PWA
// ============================================================================

// ID Folder Google Drive untuk menyimpan foto absensi dan bukti izin
// GANTI DENGAN ID FOLDER ANDA
const MAIN_FOLDER_ID = 'GANTI_DENGAN_ID_FOLDER_DRIVE_ANDA'; 

// Fungsi untuk menangani request POST dari aplikasi frontend
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action;

    if (action === 'login') {
      return handleLogin(data);
    } else if (action === 'absen') {
      return handleAbsen(data);
    } else if (action === 'izin') {
      return handleIzin(data);
    } else if (action === 'getRekap') {
      return handleGetRekap(data);
    } else if (action === 'getDailyRekapAll') {
      return handleGetDailyRekapAll(data);
    } else if (action === 'uploadUsers') {
      return handleUploadUsers(data);
    }

    return createJsonResponse({ status: 'error', message: 'Action tidak valid' });
  } catch (error) {
    return createJsonResponse({ status: 'error', message: error.toString() });
  }
}

// Fungsi untuk menangani request OPTIONS (CORS Preflight)
function doOptions(e) {
  return HtmlService.createHtmlOutput()
    .append('<script>window.close();</script>')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Helper untuk membuat response JSON dengan CORS headers
function createJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// Helper untuk mendapatkan sheet berdasarkan nama
function getSheet(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  
  // Buat sheet jika belum ada
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    // Setup header berdasarkan nama sheet
    if (sheetName === 'users') {
      sheet.appendRow(['Username', 'Password', 'Nama Lengkap', 'NIP', 'Jabatan', 'Url Avatar', 'Unit Kerja', 'Status Pegawai']);
    } else if (sheetName === 'Absensi') {
      sheet.appendRow(['Timestamp', 'Tanggal', 'Waktu', 'NIP', 'Nama', 'Type', 'Koordinat', 'Jarak', 'Link Foto']);
    } else if (sheetName === 'Izin') {
      sheet.appendRow(['Timestamp', 'NIP', 'Nama', 'Jenis Izin', 'Tgl Mulai', 'Tgl Selesai', 'Alasan', 'Link Bukti']);
    }
    // Freeze header row
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// ============================================================================
// HANDLERS
// ============================================================================

function handleLogin(data) {
  const sheet = getSheet('users');
  const dataRange = sheet.getDataRange().getValues();
  
  // Skip header (index 0)
  for (let i = 1; i < dataRange.length; i++) {
    const row = dataRange[i];
    const username = String(row[0]).trim();
    const password = String(row[1]).trim();
    
    if (username === String(data.username).trim() && password === String(data.password).trim()) {
      return createJsonResponse({
        status: 'success',
        data: {
          username: username,
          namaLengkap: row[2],
          nip: row[3],
          jabatan: row[4],
          urlAvatar: row[5],
          unitKerja: row[6],
          statusPegawai: row[7]
        }
      });
    }
  }
  
  return createJsonResponse({ status: 'error', message: 'Username atau password salah' });
}

function handleAbsen(data) {
  const sheet = getSheet('Absensi');
  const timestamp = new Date();
  
  // Format Tanggal (YYYY-MM-DD) dan Waktu (HH:MM:SS)
  const tanggal = Utilities.formatDate(timestamp, Session.getScriptTimeZone(), "yyyy-MM-dd");
  const waktu = Utilities.formatDate(timestamp, Session.getScriptTimeZone(), "HH:mm:ss");
  
  let linkFoto = '';
  if (data.fotoBase64) {
    linkFoto = saveFileToDrive(data.fotoBase64, data.fotoName);
  }
  
  sheet.appendRow([
    timestamp,
    tanggal,
    waktu,
    data.nip,
    data.nama,
    data.type,
    data.koordinat,
    data.jarak,
    linkFoto
  ]);
  
  return createJsonResponse({ status: 'success', message: 'Absensi berhasil dicatat' });
}

function handleIzin(data) {
  const sheet = getSheet('Izin');
  const timestamp = new Date();
  
  let linkBukti = '';
  if (data.buktiBase64) {
    linkBukti = saveFileToDrive(data.buktiBase64, data.buktiName);
  }
  
  sheet.appendRow([
    timestamp,
    data.nip,
    data.nama,
    data.jenisIzin,
    data.tglMulai,
    data.tglSelesai,
    data.alasan,
    linkBukti
  ]);
  
  return createJsonResponse({ status: 'success', message: 'Pengajuan izin berhasil dicatat' });
}

function handleGetRekap(data) {
  const nip = data.nip;
  
  // Ambil data Absensi
  const sheetAbsensi = getSheet('Absensi');
  const dataAbsensi = sheetAbsensi.getDataRange().getValues();
  const headersAbsensi = dataAbsensi[0];
  const resultAbsensi = [];
  
  for (let i = 1; i < dataAbsensi.length; i++) {
    if (String(dataAbsensi[i][3]) === String(nip)) {
      let rowObj = {};
      for (let j = 0; j < headersAbsensi.length; j++) {
        rowObj[headersAbsensi[j]] = dataAbsensi[i][j];
      }
      resultAbsensi.push(rowObj);
    }
  }
  
  // Ambil data Izin
  const sheetIzin = getSheet('Izin');
  const dataIzin = sheetIzin.getDataRange().getValues();
  const headersIzin = dataIzin[0];
  const resultIzin = [];
  
  for (let i = 1; i < dataIzin.length; i++) {
    if (String(dataIzin[i][1]) === String(nip)) {
      let rowObj = {};
      for (let j = 0; j < headersIzin.length; j++) {
        rowObj[headersIzin[j]] = dataIzin[i][j];
      }
      resultIzin.push(rowObj);
    }
  }
  
  return createJsonResponse({
    status: 'success',
    data: {
      absensi: resultAbsensi,
      izin: resultIzin
    }
  });
}

function handleGetDailyRekapAll(data) {
  const dateStr = data.dateStr; // Format: YYYY-MM-DD
  
  // Ambil data Absensi
  const sheetAbsensi = getSheet('Absensi');
  const dataAbsensi = sheetAbsensi.getDataRange().getValues();
  const headersAbsensi = dataAbsensi[0];
  const resultAbsensi = [];
  
  for (let i = 1; i < dataAbsensi.length; i++) {
    let rowDate = '';
    if (typeof dataAbsensi[i][1] === 'object') {
      rowDate = Utilities.formatDate(dataAbsensi[i][1], Session.getScriptTimeZone(), "yyyy-MM-dd");
    } else {
      rowDate = String(dataAbsensi[i][1]).split('T')[0].substring(0, 10);
    }
    
    if (rowDate === dateStr) {
      let rowObj = {};
      for (let j = 0; j < headersAbsensi.length; j++) {
        rowObj[headersAbsensi[j]] = dataAbsensi[i][j];
      }
      resultAbsensi.push(rowObj);
    }
  }
  
  // Ambil data Izin
  const sheetIzin = getSheet('Izin');
  const dataIzin = sheetIzin.getDataRange().getValues();
  const headersIzin = dataIzin[0];
  const resultIzin = [];
  
  for (let i = 1; i < dataIzin.length; i++) {
    let rowDate = '';
    if (typeof dataIzin[i][4] === 'object') {
      rowDate = Utilities.formatDate(dataIzin[i][4], Session.getScriptTimeZone(), "yyyy-MM-dd");
    } else {
      rowDate = String(dataIzin[i][4]).split('T')[0].substring(0, 10);
    }
    
    if (rowDate === dateStr) {
      let rowObj = {};
      for (let j = 0; j < headersIzin.length; j++) {
        rowObj[headersIzin[j]] = dataIzin[i][j];
      }
      resultIzin.push(rowObj);
    }
  }
  
  return createJsonResponse({
    status: 'success',
    data: {
      absensi: resultAbsensi,
      izin: resultIzin
    }
  });
}

function handleUploadUsers(data) {
  const sheet = getSheet('users');
  const csvData = data.csvData; // Array of arrays
  
  if (!csvData || csvData.length === 0) {
    return createJsonResponse({ status: 'error', message: 'Data CSV kosong' });
  }
  
  // Hapus data lama (kecuali header)
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).clearContent();
  }
  
  // Tulis data baru
  if (csvData.length > 0) {
    // Asumsikan csvData sudah tidak termasuk header, atau jika termasuk, kita skip
    // Di frontend kita kirim validRows yang mana mungkin termasuk header jika user tidak hapus.
    // Untuk amannya, kita cek baris pertama, jika itu header, kita skip.
    let startIndex = 0;
    if (csvData[0][0].toLowerCase().includes('username')) {
      startIndex = 1;
    }
    
    const rowsToInsert = csvData.slice(startIndex);
    if (rowsToInsert.length > 0) {
      sheet.getRange(2, 1, rowsToInsert.length, rowsToInsert[0].length).setValues(rowsToInsert);
    }
  }
  
  return createJsonResponse({ status: 'success', message: 'Data users berhasil diupdate' });
}

// ============================================================================
// UTILITIES
// ============================================================================

// Fungsi untuk menyimpan file ke Google Drive dalam folder bulan berjalan
function saveFileToDrive(base64Data, filename) {
  try {
    // Pisahkan header data:image/jpeg;base64,
    const data = base64Data.split(',')[1];
    const blob = Utilities.newBlob(Utilities.base64Decode(data), 'image/jpeg', filename);
    
    // Dapatkan folder utama
    const mainFolder = DriveApp.getFolderById(MAIN_FOLDER_ID);
    
    // Tentukan nama folder bulan berjalan (misal: "2023-10")
    const date = new Date();
    const monthFolderStr = Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyy-MM");
    
    // Cari folder bulan berjalan, jika tidak ada buat baru
    let monthFolder;
    const folders = mainFolder.getFoldersByName(monthFolderStr);
    if (folders.hasNext()) {
      monthFolder = folders.next();
    } else {
      monthFolder = mainFolder.createFolder(monthFolderStr);
      // Set folder agar bisa dilihat siapa saja yang memiliki link (opsional, tergantung kebutuhan)
      monthFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    }
    
    // Buat file di dalam folder bulan berjalan
    const file = monthFolder.createFile(blob);
    
    // Kembalikan link file
    return file.getUrl();
  } catch (error) {
    console.error("Error saving file: " + error);
    return "";
  }
}
