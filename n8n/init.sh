#!/bin/sh
# n8n'i kullanıma hazırlar: MongoDB bağlantısını ve workflows/ klasöründeki iş akışlarını
# yükler ve yayınlar. docker compose her açılışta çalıştırır; dosyalar değişmediyse bir şey yapmaz.
# Aynı adla elle eklenmiş eski kopyalar silinmez, yalnızca yayından kaldırılır.
set -eu

flows=/asistan/workflows
stamp=/home/node/.n8n/asistan-kurulum
version=$( (cat "$flows"/*.json; echo "$MONGO_USER:$MONGO_PASSWORD") | sha256sum | cut -d' ' -f1)
if [ "$(cat "$stamp" 2>/dev/null)" = "$version" ]; then
  echo "İş akışları güncel."
  exit 0
fi

case "$MONGO_PASSWORD$N8N_ENCRYPTION_KEY" in
  *degistir_beni*) echo "UYARI: .env dosyasında örnek parolalar duruyor. İlk açılıştan önce değiştirin." ;;
esac

# Parolayı içeren dosya yalnızca içe aktarma sırasında, bu kapsayıcının içinde durur.
credential=$(mktemp)
node -e '
  const { MONGO_USER, MONGO_PASSWORD } = process.env;
  const login = `${encodeURIComponent(MONGO_USER)}:${encodeURIComponent(MONGO_PASSWORD)}`;
  console.log(JSON.stringify([{
    id: "asistanMongoCredential", name: "Asistan Mongo", type: "mongoDb",
    data: {
      configurationType: "connectionString",
      connectionString: `mongodb://${login}@mongo:27017/?authSource=admin`,
      database: "asistan",
    },
  }]));' > "$credential"
n8n import:credentials --input="$credential"
rm "$credential"

n8n import:workflow --separate --input="$flows"
installed=$(n8n list:workflow)
for file in "$flows"/*.json; do
  name=$(basename "$file" .json)
  for old in $(echo "$installed" | awk -F'|' -v n="$name" '$2 == n && $1 != "asistan-" n { print $1 }'); do
    echo "Eski kopya yayından kaldırılıyor: $name ($old)"
    n8n unpublish:workflow --id="$old"
  done
  n8n publish:workflow --id="asistan-$name"
done
echo "$version" > "$stamp"
echo "7 iş akışı yayında."
