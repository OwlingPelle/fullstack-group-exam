# Stars Cantina – instruktioner för opponering

Välkomna! Här beskriver vi hur ni testar vår app **Stars Cantina**, en beställningsapp för en påhittad restaurang i retro-Star Wars-stil. Appen är skriven på engelska, så knappar och rubriker nedan står på engelska precis som i appen.

**Appen:** https://fullstack-cantina.netlify.app/
**GitHub:** https://github.com/OwlingPelle/fullstack-group-exam

---

## Innehåll

1. [Inloggningsuppgifter](#1-inloggningsuppgifter)
2. [Viktigt – det här får ni inte göra](#2-viktigt--det-här-får-ni-inte-göra)
3. [Startsidan](#3-startsidan)
4. [Menyn och varukorgen](#4-menyn-och-varukorgen)
5. [Logga in och skapa konto](#5-logga-in-och-skapa-konto)
6. [Genomföra ett köp med Stripe](#6-genomföra-ett-köp-med-stripe)
7. [Kundsidan – mina ordrar](#7-kundsidan--mina-ordrar)
8. [Staff – hantera ordrar](#8-staff--hantera-ordrar)
9. [Se ordern uppdateras i realtid (WebSockets)](#9-se-ordern-uppdateras-i-realtid-websockets)
10. [Admin – kontrollrummet](#10-admin--kontrollrummet)
11. [AI-chatboten](#11-ai-chatboten)
12. [Felsökning](#12-felsökning)

---

## 1. Inloggningsuppgifter

Man loggar in med **användarnamn** (inte e-post) och lösenord.

| Roll | Användarnamn | E-post | Lösenord |
|---|---|---|---|
| **STAFF** | `staff` | staff@starscantina.se | `staffpassword` |
| **ADMIN** | `admin` | admin@starscantina.se | `adminpassword` |
| **CUSTOMER** | `user` | user@starscantina.se | `userpassword` |

Efter inloggning skickas man automatiskt till rätt sida beroende på roll:

- **Customer** → `/customer` (My orders)
- **Staff** → `/staff` (Order desk)
- **Admin** → `/admin` (Control room)

---

## 2. Viktigt – det här får ni inte göra

Alla i gruppen delar på samma testkonton och samma databas. För att appen ska fungera för alla ber vi er att **inte** göra följande:

**Som ADMIN:**

- ❌ **Ta inte bort** någon maträtt eller dryck (knappen **Remove** i *Food menu*).
- ❌ **Ändra inte** namn, beskrivning, kategori eller färg på någon maträtt eller dryck.
- ❌ Lägg inte till nya maträtter (**+ Add menu item**).
- ❌ Ta inte bort staff-kontot (knappen **Remove** under *Personnel*).
- ❌ Ändra inte e-post eller lösenord på andra konton (knappen **Edit** under *Accounts*).
- ✅ **Det här får ni göra:** testa att **byta pris** på en rätt eller dryck och spara, så ser ni att admin-verktygen fungerar. Ändra gärna tillbaka till det ursprungliga priset efteråt.

**På alla testkonton (staff, admin och user):**

- ❌ Byt inte lösenord eller e-post under **Account settings**.
- ❌ Klicka inte på **Delete account**.

> 💡 Vill ni testa att byta lösenord eller radera ett konto? Skapa då ett **eget** kundkonto (se avsnitt 5) och testa på det.

---

## 3. Startsidan

Startsidan (`/`) visar restaurangens logga.

- **MUSIC ON / MUSIC OFF** – slår på och av bakgrundsmusiken. Webbläsare blockerar ofta ljud tills man har klickat någonstans på sidan, så musiken kan starta först efter första klicket.
- **OUR STORY** – öppnar en Star Wars-inspirerad "intro-text" med egen musik. Stäng med **Back to Cantina** eller med Esc-tangenten.
- **Navigeringsfältet längst ner** finns på de flesta sidor:
  - **Home** – startsidan
  - **Menu** – menyn
  - **Cart** – varukorgen
  - **Account** – inloggning (eller din egen sida om du redan är inloggad)

---

## 4. Menyn och varukorgen

### Menyn (`/menu`)

- Överst syns öppettiderna och en varukorgsikon med antal varor.
- Filtrera med knapparna **All**, **Main dishes** och **Drinks**.
- Klicka **+ Add** för att lägga en rätt eller dryck i varukorgen.
- Menyn hämtas från vår databas (DynamoDB i AWS) och bilderna från S3.

### Varukorgen (`/cart`)

- **−** och **+** minskar och ökar antalet.
- Papperskorgsikonen tar bort varan helt.
- **Total** visar totalsumman.
- **Proceed to checkout →** går vidare till betalning.

Vem får betala?

- Är du **inte inloggad** får du välja **Log in** eller **Create account**. När du har loggat in som kund skickas du tillbaka till varukorgen.
- Är du inloggad som **staff eller admin** visas meddelandet *"Only customer accounts can place orders."* Bara kunder kan lägga ordrar.
- Är du inloggad som **customer** kommer du till betalsidan.

Varukorgen sparas i webbläsaren, så den finns kvar även om du laddar om sidan.

---

## 5. Logga in och skapa konto

### Logga in

1. Klicka **Account** i navigeringsfältet.
2. Fyll i **USERNAME** och **PASSWORD** (se tabellen i avsnitt 1).
3. Klicka **LOG IN**.

Fel uppgifter ger ett felmeddelande under formuläret.

### Skapa eget konto

1. Klicka **Account** och sedan **Create account** längst ner.
2. Fyll i användarnamn (minst 4 tecken), e-post och lösenord (minst 8 tecken) två gånger.
3. Klicka **CREATE ACCOUNT**. Du skickas tillbaka till inloggningen och kan logga in.

Nya konton blir alltid **customer**.

### Logga ut

Klicka **Log out** uppe till höger på din sida (customer, staff eller admin).

---

## 6. Genomföra ett köp med Stripe

Betalningen sker i Stripes **testläge**, så inga riktiga pengar dras.

1. Logga in som **customer** (`user` / `userpassword`).
2. Gå till **Menu** och lägg till några rätter eller drycker med **+ Add**.
3. Gå till **Cart** och klicka **Proceed to checkout →**.
4. På betalsidan visas din order (**Your order**) och Stripes kortformulär.
5. Fyll i testkortet:

   | Fält | Värde |
   |---|---|
   | Kortnummer | `4242 4242 4242 4242` |
   | Utgångsdatum | `12/30` |
   | CVC | `123` |

   Om Stripe frågar efter land eller postnummer kan ni fylla i vad som helst.
6. Klicka **Pay … kr** längst ner.
7. När betalningen har gått igenom visas ett **kvitto** med ordernummer och Stripes betalnings-id.
8. Klicka **See my orders** för att komma till din ordersida.

### ⚠️ Om kortet fylls i automatiskt (Stripe Link)

Om du någon gång har sparat ett kort i webbläsaren kan Stripe **Link** fylla i det automatiskt, och då kan du inte skriva in testkortet. Klicka i så fall på **Change payment method** i Stripes formulär. Då kan du fylla i testkortets uppgifter igen och genomföra köpet.

### Hur det fungerar (kort)

- Frontend skickar bara **id och antal** för varorna till backend. Backend räknar själv ut priset från menyn i databasen och skapar en *PaymentIntent* hos Stripe. Därför går det inte att fuska med priset i webbläsaren.
- Kortuppgifterna skickas direkt till Stripe och passerar aldrig vår server.
- När betalningen har lyckats sparas ordern i DynamoDB med status **Pending**.

---

## 7. Kundsidan – mina ordrar

Som inloggad **customer** (`/customer`) ser du:

- **Order history** – alla dina ordrar, nyast först.
- För varje order: ordernummer, datum, vad du har beställt, totalpris och en **statusmätare** med stegen **Pending → Received → On the way → Delivered**.
- **Show receipt** – visar kvittot för ordern igen.
- En indikator uppe till höger:
  - **Live updates** – du är ansluten via WebSocket och ser ändringar direkt.
  - **Reconnecting** – anslutningen försöker återansluta automatiskt.
- **Account settings** – ändra e-post eller lösenord, eller radera kontot. **Gör inte detta på testkontot `user`** (se avsnitt 2).

---

## 8. Staff – hantera ordrar

Logga in som **staff** (`staff` / `staffpassword`). Du kommer till **Order desk** (`/staff`).

- Alla kunders ordrar visas med kundens namn, datum, order-id, varor och totalpris.
- Nya ordrar hämtas automatiskt var 15:e sekund. Klicka **Refresh** för att hämta direkt.
- Varje order har en knapp som flyttar den till nästa steg:
  1. **Mark received** → status blir *Received*
  2. **Mark on the way** → status blir *On the way*
  3. **Mark delivered** → status blir *Delivered*
- När ordern är levererad står det *"This order is complete."*

En order kan bara flyttas **ett steg framåt** i taget. Backend stoppar försök att hoppa över steg eller gå bakåt.

---

## 9. Se ordern uppdateras i realtid (WebSockets)

Det här är det roligaste att testa! Man kan vara inloggad som **staff** och **customer** samtidigt och se ordern ändras live.

1. **Fönster 1:** logga in som **customer** (`user`) och gör ett köp enligt avsnitt 6. Gå sedan till **See my orders**.
2. **Fönster 2:** öppna appen i ett **nytt fönster** och logga in som **staff** (`staff`).
3. Lägg fönstren bredvid varandra.
4. I staff-fönstret: klicka **Mark received**, sedan **Mark on the way** och till sist **Mark delivered**.
5. I kund-fönstret ser du statusmätaren flytta sig direkt, **utan att ladda om sidan**.

### Tips för att vara inloggad med två roller samtidigt

Inloggningen sparas per flik (i `sessionStorage`). Därför:

- ✅ Öppna en **ny flik eller ett nytt fönster** och skriv in adressen, eller använd ett **privat/inkognito-fönster**.
- ❌ Använd **inte** "Duplicera flik". Då kopieras inloggningen och båda flikarna blir samma användare.

### Hur det fungerar (kort)

- Kundsidan hämtar en kortlivad *tracking token* från backend och ansluter till vårt WebSocket-API i AWS.
- När staff ändrar status sparas den i DynamoDB, och backend skickar den uppdaterade ordern till kundens WebSocket-anslutning.
- Kundsidan tar emot meddelandet och uppdaterar ordern direkt på skärmen.

---

## 10. Admin – kontrollrummet

Logga in som **admin** (`admin` / `adminpassword`). Du kommer till **Control room** (`/admin`). Till vänster finns en meny:

### Overview

Översikt med antal menyrätter, staff-konton och kundkonton.

### Food menu

Lista med alla rätter och drycker.

- ✅ **Testa så här:** klicka **Edit** på en rätt, ändra **Price (kr)**, klicka **Save changes**. Gå sedan till **Menu** och se att det nya priset syns där. Ändra gärna tillbaka priset efteråt.
- ❌ Ändra inget annat, ta inte bort något och lägg inte till nya rätter (se avsnitt 2).

### Personnel

Visar staff-kontona. ❌ Klicka inte på **Remove**.

### Accounts

Visar alla konton (admin, staff och customer). Admin kan ändra e-post och lösenord för staff- och kundkonton med **Edit**. ❌ Gör inte det på testkontona. Testa gärna på ett eget kundkonto som ni har skapat i stället.

### My account

Visar admin-kontots uppgifter. ❌ Ändra inget under **Account settings**.

### Säkerhet

- Admin-sidorna kräver inloggning med admin-roll. Backend kontrollerar rollen i JWT-token på varje anrop, så det räcker inte att bara gå till `/admin` i adressfältet.
- Lösenord sparas krypterade (hashade med bcrypt) i databasen.

---

## 11. AI-chatboten

På **startsidan** och **menysidan** finns en rund droid-knapp nere i hörnet.

1. Klicka på den för att öppna **Cantina Droid of Wisdom**.
2. Ställ en fråga om öppettider, t.ex. *"When are you open?"* eller *"Are you open on Christmas?"*.
3. Stäng chatten med krysset.

Chatboten använder AWS Bedrock (Amazon Nova Micro) via LangChain. Just nu svarar den **bara på frågor om öppettider**.

---

## 12. Felsökning

| Problem | Lösning |
|---|---|
| Testkortet går inte att skriva in, ett sparat kort visas | Klicka **Change payment method** i Stripes formulär (se avsnitt 6). |
| "Only customer accounts can place orders." | Du är inloggad som staff eller admin. Logga in som `user`. |
| Kunden ser inte statusändringen direkt | Kontrollera att det står **Live updates** på kundsidan. Står det **Reconnecting**, vänta några sekunder. |
| Båda flikarna är inloggade som samma användare | Du har duplicerat fliken. Öppna en ny flik eller ett privat fönster i stället. |
| Ny order syns inte hos staff | Klicka **Refresh**, eller vänta upp till 15 sekunder. |
| Musiken startar inte | Klicka någonstans på sidan, eller på **MUSIC OFF**. Webbläsaren blockerar ljud innan första klicket. |
| Man blir utloggad | Inloggningen gäller en viss tid. Logga bara in igen. |

---

Lycka till med opponeringen! ✨
