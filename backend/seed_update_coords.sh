#!/bin/bash
# Update all 70 contacts with coordinates and address data

TOKEN=$(curl -s -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"contato@integrasac.com.br","password":"12345678"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('token',''))")

if [ -z "$TOKEN" ]; then echo "Login failed"; exit 1; fi
echo "Token obtained. Updating contacts with coordinates..."

API="http://localhost:8080/contacts"
AUTH="Authorization: Bearer $TOKEN"
CT="Content-Type: application/json"

# Get all contact IDs
IDS=$(curl -s "$API/?pageNumber=1&searchParam=" -H "$AUTH" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for c in data.get('contacts', []):
    print(c['id'])
" 2>/dev/null)

# Ribeirão Pires center: -23.7112, -46.3928
# Generate slight variations for each contact
COUNT=0
for ID in $IDS; do
  # Generate random offset within ~2km of city center
  LAT=$(python3 -c "import random; print(f'{-23.7112 + random.uniform(-0.015, 0.015):.6f}')")
  LNG=$(python3 -c "import random; print(f'{-46.3928 + random.uniform(-0.015, 0.015):.6f}')")
  
  # Pick a neighborhood based on count
  case $((COUNT % 5)) in
    0) NEIGH="Centro"; STREET="Rua XV de Novembro"; CEP="09400-000" ;;
    1) NEIGH="Santa Luzia"; STREET="Av. Pref. Valdírio Prisco"; CEP="09400-100" ;;
    2) NEIGH="Jardim Caçula"; STREET="Rua Capitão José Gallo"; CEP="09401-000" ;;
    3) NEIGH="Represa"; STREET="Rua São José"; CEP="09402-000" ;;
    4) NEIGH="Colônia"; STREET="Rua Humberto de Campos"; CEP="09403-000" ;;
  esac
  
  NUM=$((RANDOM % 500 + 1))
  
  curl -s -X PUT "$API/$ID" -H "$CT" -H "$AUTH" \
    -d "{\"latitude\":$LAT,\"longitude\":$LNG,\"city\":\"Ribeirão Pires\",\"state\":\"SP\",\"neighborhood\":\"$NEIGH\",\"street\":\"$STREET\",\"addressNumber\":\"$NUM\",\"cep\":\"$CEP\"}" > /dev/null 2>&1
  
  COUNT=$((COUNT + 1))
  echo -n "."
done

echo ""
echo "Done! $COUNT contacts updated with coordinates and addresses."
