#!/bin/bash
TOKEN=$(curl -s -m 5 -X POST http://localhost:8080/auth/login -H "Content-Type: application/json" -d '{"email":"contato@integrasac.com.br","password":"12345678"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('token',''))" 2>/dev/null)
if [ -z "$TOKEN" ]; then echo "Login failed"; exit 1; fi
echo "Token OK"
A="Authorization: Bearer $TOKEN"
C="Content-Type: application/json"
U="http://localhost:8080"

# Create tags
T1=$(curl -s -m 5 -X POST "$U/tags" -H "$C" -H "$A" -d '{"name":"Atendimento","color":"#2196F3","kanban":0}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)
T2=$(curl -s -m 5 -X POST "$U/tags" -H "$C" -H "$A" -d '{"name":"Urgente","color":"#F44336","kanban":0}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)
T3=$(curl -s -m 5 -X POST "$U/tags" -H "$C" -H "$A" -d '{"name":"Proposição","color":"#FF9800","kanban":0}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)
T4=$(curl -s -m 5 -X POST "$U/tags" -H "$C" -H "$A" -d '{"name":"Evento","color":"#9C27B0","kanban":0}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)
T5=$(curl -s -m 5 -X POST "$U/tags" -H "$C" -H "$A" -d '{"name":"Liderança","color":"#4CAF50","kanban":0}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)
T6=$(curl -s -m 5 -X POST "$U/tags" -H "$C" -H "$A" -d '{"name":"VIP","color":"#E91E63","kanban":0}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)
echo "Tags: Atend=$T1 Urg=$T2 Prop=$T3 Evt=$T4 Lid=$T5 VIP=$T6"

# Get contact IDs
IDS=($(curl -s -m 5 "$U/contacts/?pageNumber=1&searchParam=" -H "$A" | python3 -c "import sys,json; [print(c['id']) for c in json.load(sys.stdin).get('contacts',[])]" 2>/dev/null))
echo "Contacts: ${#IDS[@]}"

# Assign tags via contact update (tagIds replaces all tags)
assign() { curl -s -m 5 -X PUT "$U/contacts/$1" -H "$C" -H "$A" -d "{\"tagIds\":[$2]}" > /dev/null 2>&1; echo -n "."; }

# 15 Atendimento
for i in $(seq 0 14); do [ -n "${IDS[$i]}" ] && assign "${IDS[$i]}" "$T1"; done
# 8 Urgente
for i in $(seq 15 22); do [ -n "${IDS[$i]}" ] && assign "${IDS[$i]}" "$T2"; done
# 10 Proposição
for i in $(seq 23 32); do [ -n "${IDS[$i]}" ] && assign "${IDS[$i]}" "$T3"; done
# 12 Evento
for i in $(seq 33 44); do [ -n "${IDS[$i]}" ] && assign "${IDS[$i]}" "$T4"; done
# 10 Liderança
for i in $(seq 45 54); do [ -n "${IDS[$i]}" ] && assign "${IDS[$i]}" "$T5"; done
# 5 VIP
for i in $(seq 55 59); do [ -n "${IDS[$i]}" ] && assign "${IDS[$i]}" "$T6"; done

echo ""
echo "Done! 15 Atend, 8 Urgente, 10 Proposição, 12 Evento, 10 Liderança, 5 VIP"
