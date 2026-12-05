let maps, koordinate; 
let sveTacke = JSON.parse(localStorage.getItem('points')) || [];
let trenutnaTacka = null;

function kreirajMapu() {
  maps = L.map('mapa').fitWorld();
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
  }).addTo(maps);

  maps.locate({ setView: true, maxZoom: 16 });

  maps.on('locationfound', e => {
    koordinate = e.latlng;
    L.marker(koordinate).addTo(maps).bindPopup("Trenutna lokacija").openPopup();
  });

  maps.on('locationerror', () => alert("Nije moguce dobiti lokaciju."));
}


function prikaziTacke() {
  document.getElementById('lista1').innerHTML = '';
  maps.eachLayer(element => {
    if (element instanceof L.Marker && !element.getPopup().getContent().includes("Trenutna lokacija")) {
      maps.removeLayer(element);
    }
  });


  let izabranaKategorija = document.getElementById('filter').value;

  sveTacke.forEach((tacka, i) => {
    
    if (izabranaKategorija !== 'Sve' && tacka.kategorija !== izabranaKategorija) return;

    const marker = L.marker([tacka.lat, tacka.lng]).addTo(maps);
    let infoTacke = `<b>${tacka.kategorija}</b><br>${tacka.opis}<br>${tacka.vreme}`;
    if (tacka.slika) infoTacke += `<br><img src="${tacka.slika}" class="slicica" />`;
    infoTacke += `<br><button onclick="obrisiTacku(${i})" class="obrisi">🗑️ Obriši</button>`;
    marker.bindPopup(infoTacke);

    const li = document.createElement('li');
    li.innerHTML = `${tacka.kategorija}: ${tacka.opis} (${tacka.vreme})`;
    li.onclick = () => {
      maps.setView([tacka.lat, tacka.lng], 16);
      marker.openPopup();
    };
    document.getElementById('lista1').appendChild(li);
  });
}

function kompresujSliku(fajl, maxSirina = 800, maxVisina = 600, kvalitet = 0.7) {
  return new Promise((resolve, reject) => {
    const slika = new Image();
    const citac = new FileReader();
    citac.onload = e => slika.src = e.target.result;
    citac.onerror = reject;

    slika.onload = () => {
      let { width, height } = slika;
      if (width > maxSirina) {
        height *= maxSirina / width;
        width = maxSirina;
      }
      if (height > maxVisina) {
        width *= maxVisina / height;
        height = maxVisina;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const kontekst = canvas.getContext('2d');
      kontekst.drawImage(slika, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', kvalitet));
    };

    slika.onerror = reject;
    citac.readAsDataURL(fajl);
  });
}

function prikaziFormu() {
  document.getElementById('deo3').style.display = 'block';
  document.getElementById('deo2').style.display = 'block';
}
function sakrijFormu() {
  document.getElementById('deo2').style.display = 'none';
  document.getElementById('deo3').style.display = 'none';
  document.getElementById('beleske').value = '';
  document.getElementById('dodajsliku').value = '';
  document.getElementById('select1').selectedIndex = 0;
  trenutnaTacka = null;
}

document.getElementById('dugme1').addEventListener('click', () => {
  if (!koordinate) return alert('Lokacija nije dostupna još.');
  trenutnaTacka = { lat: koordinate.lat, lng: koordinate.lng };
  prikaziFormu();
});

document.getElementById('sacuvajDugme').addEventListener('click', async () => {
  const beleske = document.getElementById('beleske').value.trim();
  const izabranaKategorija = document.getElementById('select1').value;
  const dodajsliku = document.getElementById('dodajsliku');
  if (!beleske) return alert('Unesi opis.');

  let slikaTacke = null;
  if (dodajsliku.files.length > 0) {
    try {
      slikaTacke = await kompresujSliku(dodajsliku.files[0]);
    } catch {
      alert('Greška pri kompresiji slike.');
      return;
    }
  }

  const tacka = {
    lat: trenutnaTacka.lat,
    lng: trenutnaTacka.lng,
    opis: beleske,
    kategorija: izabranaKategorija,
    slika: slikaTacke,
    vreme: new Date().toLocaleString()
  };

  sveTacke.push(tacka);
  localStorage.setItem('points', JSON.stringify(sveTacke));
  sakrijFormu();
  prikaziTacke();
});

document.getElementById('otkaziDugme').addEventListener('click', sakrijFormu);
document.getElementById('deo2').addEventListener('click', sakrijFormu);


document.getElementById('filter').addEventListener('change', prikaziTacke);

kreirajMapu();
prikaziTacke();

function obrisiTacku(index) {
  if (confirm("Da li sigurno želite da obrišete ovu tačku?")) {
    sveTacke.splice(index, 1);
    localStorage.setItem('points', JSON.stringify(sveTacke));
    prikaziTacke();
  }
}
