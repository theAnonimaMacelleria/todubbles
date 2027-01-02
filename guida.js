'use strict';

// I testi della guida e dell'informativa sulla privacy, in ogni lingua: [titolo, testo].
// Tra parentesi quadre ci sono i nomi dei tasti, in italiano: vengono tradotti da soli con testi.js.
// Se cambia quello che passa online (postino.js), va aggiornata anche l'informativa.
// L'indirizzo per domande e richieste: è scritto solo qui
const CONTATTO = 'todubbles@theanonimamacelleria.it';
const PRIVACY_DEL = new Date(2026, 11, 30);

const GUIDE = {
  it: [
    ['Creare una bolla', 'Tocca + nel menu in basso, scrivi cosa devi fare e salva. Ogni attività diventa una bolla. Per cambiarla, toccala. Con il + sotto l’icona di una categoria la crei già in quel gruppo.'],
    ['Grandezza e colore', 'Il colore dipende dalla categoria. La bolla è più grande e accesa se l’attività è importante o la scadenza è vicina. Quelle [Super urgente] brillano.'],
    ['Step', 'Dividi un’attività in piccoli passi: appaiono come bolle dentro la bolla. Il primo è il più grande. Nella scheda li riordini trascinandoli; sulla bacheca li tocchi per segnarli come fatti.'],
    ['Attività che si ripetono', 'Se un’attività ha una scadenza, nella scheda puoi attivare [Si ripete] e scegliere ogni quanto. Quando la completi si riprogramma da sola e resta tra le [Nascoste] finché la nuova scadenza non si avvicina.'],
    ['Completare', 'Tocca il cerchietto sulla bolla. L’attività passa in [Archivio], dove puoi ripristinarla. Se hai sbagliato, sul computer premi Ctrl+Z (Cmd+Z su Mac).'],
    ['Filtrare e nascondere', 'I menu [Categorie] e [Priorità] in alto mostrano solo le bolle che scegli. Con [Nascondi la bolla], nella scheda, un’attività sparisce e torna quando vuoi tu. Intanto la trovi in [Categorie], alla voce [Nascoste].'],
    ['Categorie e colori', 'Nella pagina [Categorie] cambi nomi e colori, oppure usi un preset già pronto. Tocca l’icona per cambiarla. In [Aspetto] scegli la grafica: con [Essenziale], il sole o la luna in alto cambia lo sfondo.'],
    ['Cambiare lingua', 'Todubbles usa la lingua del dispositivo. Per sceglierne un’altra, tocca l’ingranaggio in alto a destra.'],
    ['Usarla su più dispositivi', 'In [Archivio] tocca [Collega un dispositivo] e inquadra il QR con l’altro, oppure lì tocca [Ho già un codice]. Da quel momento le attività sono le stesse ovunque. Conserva il codice: serve anche per recuperarle, e chi lo conosce può vederle.'],
    ['Mandare una bolla a qualcuno', 'L’altra persona apre [Archivio], tocca [Attiva] e ti dà il suo ID. Tu apri una bolla, tocca [Invia a un\'altra persona…] e scrivi l’ID. Ne riceve una copia e decide se accettarla.'],
    ['Installarla come app', 'Computer: apri Todubbles in Chrome o Edge, poi [Archivio] e [Installa].\nAndroid: in Chrome apri il menu con i tre puntini e scegli di installare l’app o aggiungerla alla schermata Home.\niPhone e iPad: in Safari tocca Condividi e poi “Aggiungi alla schermata Home”.'],
    ['Non perdere le attività', 'Le attività sono salvate nel browser: se cancelli i suoi dati, spariscono. Ogni tanto apri [Archivio] e tocca [Esporta] per salvarne una copia. Con [Importa] la recuperi.']
  ],
  en: [
    ['Create a bubble', 'Tap + in the bottom menu, write what you need to do and save. Every task becomes a bubble. Tap it to edit it. Use the + below a category’s icon to create it in that group.'],
    ['Size and color', 'The color comes from the category. A bubble is bigger and brighter when the task is important or due soon. [Super urgente] ones glow.'],
    ['Steps', 'Split a task into small steps: they appear as bubbles inside the bubble. The first is the biggest. Drag them to reorder in the task window; tap them on the board to mark them done.'],
    ['Repeating tasks', 'If a task has a due date, turn on [Si ripete] in the task window and choose how often. When you complete it, it reschedules itself and stays under [Nascoste] until the new due date gets close.'],
    ['Complete', 'Tap the small circle on the bubble. The task moves to [Archivio], where you can restore it. Made a mistake? On a computer press Ctrl+Z (Cmd+Z on Mac).'],
    ['Filter and hide', 'The [Categorie] and [Priorità] menus at the top show only the bubbles you pick. With [Nascondi la bolla], in the task window, a task disappears and comes back when you want. Meanwhile, find it in [Categorie], under [Nascoste].'],
    ['Categories and colors', 'On the [Categorie] page you can change names and colors, or use a ready-made preset. Tap the icon to change it. Under [Aspetto] you choose the look: with [Essenziale], the sun or moon at the top switches the background.'],
    ['Change language', 'Todubbles uses your device’s language. To pick another one, tap the gear at the top right.'],
    ['Use it on several devices', 'In [Archivio] tap [Collega un dispositivo] and scan the QR code with the other device, or tap [Ho già un codice] there. From then on your tasks are the same everywhere. Keep the code safe: it also recovers your tasks, and anyone who has it can see them.'],
    ['Send a bubble to someone', 'The other person opens [Archivio], taps [Attiva] and gives you their ID. Open a bubble, tap [Invia a un\'altra persona…] and enter the ID. They get a copy and decide whether to accept it.'],
    ['Install it as an app', 'Computer: open Todubbles in Chrome or Edge, then [Archivio] and [Installa].\nAndroid: in Chrome open the three-dot menu and choose to install the app or add it to the Home screen.\niPhone and iPad: in Safari tap Share, then “Add to Home Screen”.'],
    ['Don’t lose your tasks', 'Tasks are saved in the browser: if you clear its data, they’re gone. Now and then open [Archivio] and tap [Esporta] to save a copy. Use [Importa] to get it back.']
  ],
  es: [
    ['Crear una burbuja', 'Toca + en el menú de abajo, escribe lo que tienes que hacer y guarda. Cada tarea se convierte en una burbuja. Tócala para cambiarla. Con el + debajo del icono de una categoría, la creas ya en ese grupo.'],
    ['Tamaño y color', 'El color depende de la categoría. La burbuja es más grande y viva si la tarea es importante o vence pronto. Las de [Super urgente] brillan.'],
    ['Pasos', 'Divide una tarea en pequeños pasos: aparecen como burbujas dentro de la burbuja. El primero es el más grande. En la ficha los reordenas arrastrándolos; en el tablero los tocas para marcarlos como hechos.'],
    ['Tareas que se repiten', 'Si una tarea tiene fecha límite, en la ficha puedes activar [Si ripete] y elegir cada cuánto. Al completarla se reprograma sola y queda en [Nascoste] hasta que se acerca la nueva fecha.'],
    ['Completar', 'Toca el circulito de la burbuja. La tarea pasa a [Archivio], donde puedes restaurarla. Si te has equivocado, en el ordenador pulsa Ctrl+Z (Cmd+Z en Mac).'],
    ['Filtrar y ocultar', 'Los menús [Categorie] y [Priorità] de arriba muestran solo las burbujas que elijas. Con [Nascondi la bolla], en la ficha, una tarea desaparece y vuelve cuando quieras. Mientras tanto, la encuentras en [Categorie], en [Nascoste].'],
    ['Categorías y colores', 'En la página [Categorie] cambias nombres y colores, o usas un preajuste. Toca el icono para cambiarlo. En [Aspetto] eliges el diseño: con [Essenziale], el sol o la luna de arriba cambia el fondo.'],
    ['Cambiar el idioma', 'Todubbles usa el idioma del dispositivo. Para elegir otro, toca el engranaje de arriba a la derecha.'],
    ['Usarla en varios dispositivos', 'En [Archivio] toca [Collega un dispositivo] y escanea el QR con el otro, o toca allí [Ho già un codice]. Desde ese momento las tareas son las mismas en todos. Guarda bien el código: también sirve para recuperarlas, y quien lo tenga puede verlas.'],
    ['Enviar una burbuja a alguien', 'La otra persona abre [Archivio], toca [Attiva] y te da su ID. Abre una burbuja, toca [Invia a un\'altra persona…] y escribe el ID. Recibe una copia y decide si la acepta.'],
    ['Instalarla como app', 'Ordenador: abre Todubbles en Chrome o Edge, luego [Archivio] e [Installa].\nAndroid: en Chrome abre el menú de tres puntos y elige instalar la app o añadirla a la pantalla de inicio.\niPhone y iPad: en Safari toca Compartir y luego «Añadir a pantalla de inicio».'],
    ['No perder las tareas', 'Las tareas se guardan en el navegador: si borras sus datos, desaparecen. De vez en cuando abre [Archivio] y toca [Esporta] para guardar una copia. Con [Importa] la recuperas.']
  ],
  fr: [
    ['Créer une bulle', 'Touchez + dans le menu du bas, écrivez ce que vous devez faire et enregistrez. Chaque tâche devient une bulle. Touchez-la pour la modifier. Avec le + sous l’icône d’une catégorie, vous la créez directement dans ce groupe.'],
    ['Taille et couleur', 'La couleur dépend de la catégorie. La bulle est plus grande et plus vive si la tâche est importante ou bientôt due. Celles marquées [Super urgente] brillent.'],
    ['Étapes', 'Divisez une tâche en petites étapes : elles apparaissent comme des bulles dans la bulle. La première est la plus grande. Dans la fiche, faites-les glisser pour changer l’ordre ; sur le tableau, touchez-les pour les marquer comme faites.'],
    ['Tâches répétitives', 'Si une tâche a une échéance, activez [Si ripete] dans la fiche et choisissez la fréquence. Une fois terminée, elle se reprogramme seule et reste dans [Nascoste] jusqu’à l’approche de la nouvelle échéance.'],
    ['Terminer', 'Touchez le petit cercle de la bulle. La tâche passe dans [Archivio], où vous pouvez la restaurer. En cas d’erreur, sur ordinateur, appuyez sur Ctrl+Z (Cmd+Z sur Mac).'],
    ['Filtrer et masquer', 'Les menus [Categorie] et [Priorità], en haut, n’affichent que les bulles choisies. Avec [Nascondi la bolla], dans la fiche, une tâche disparaît et revient quand vous voulez. En attendant, elle se trouve dans [Categorie], sous [Nascoste].'],
    ['Catégories et couleurs', 'Dans la page [Categorie], changez les noms et les couleurs, ou utilisez un préréglage. Touchez l’icône pour la changer. Dans [Aspetto], choisissez le style : avec [Essenziale], le soleil ou la lune en haut change le fond.'],
    ['Changer de langue', 'Todubbles utilise la langue de l’appareil. Pour en choisir une autre, touchez l’engrenage en haut à droite.'],
    ['L’utiliser sur plusieurs appareils', 'Dans [Archivio], touchez [Collega un dispositivo] et scannez le QR avec l’autre appareil, ou touchez-y [Ho già un codice]. Vos tâches sont alors les mêmes partout. Conservez le code : il sert aussi à les récupérer, et toute personne qui le connaît peut les voir.'],
    ['Envoyer une bulle à quelqu’un', 'L’autre personne ouvre [Archivio], touche [Attiva] et vous donne son ID. Ouvrez une bulle, touchez [Invia a un\'altra persona…] et saisissez l’ID. Elle reçoit une copie et décide de l’accepter ou non.'],
    ['L’installer comme application', 'Ordinateur : ouvrez Todubbles dans Chrome ou Edge, puis [Archivio] et [Installa].\nAndroid : dans Chrome, ouvrez le menu à trois points et choisissez d’installer l’application ou de l’ajouter à l’écran d’accueil.\niPhone et iPad : dans Safari, touchez Partager puis « Sur l’écran d’accueil ».'],
    ['Ne pas perdre vos tâches', 'Les tâches sont enregistrées dans le navigateur : si vous effacez ses données, elles disparaissent. De temps en temps, ouvrez [Archivio] et touchez [Esporta] pour en garder une copie. [Importa] permet de la récupérer.']
  ],
  de: [
    ['Eine Blase erstellen', 'Tippe unten im Menü auf +, schreib auf, was zu tun ist, und speichere. Jede Aufgabe wird zu einer Blase. Tippe sie an, um sie zu ändern. Mit dem + unter dem Symbol einer Kategorie entsteht sie gleich in dieser Gruppe.'],
    ['Größe und Farbe', 'Die Farbe kommt von der Kategorie. Eine Blase ist größer und kräftiger, wenn die Aufgabe wichtig oder bald fällig ist. Blasen mit [Super urgente] leuchten.'],
    ['Schritte', 'Teile eine Aufgabe in kleine Schritte: Sie erscheinen als Blasen in der Blase. Der erste ist am größten. Im Aufgabenfenster änderst du die Reihenfolge durch Ziehen; auf der Pinnwand tippst du sie an, um sie abzuhaken.'],
    ['Wiederkehrende Aufgaben', 'Hat eine Aufgabe einen Termin, kannst du im Aufgabenfenster [Si ripete] einschalten und den Abstand wählen. Nach dem Erledigen plant sie sich selbst neu und bleibt unter [Nascoste], bis der neue Termin näher rückt.'],
    ['Erledigen', 'Tippe auf den kleinen Kreis in der Blase. Die Aufgabe wandert nach [Archivio], wo du sie zurückholen kannst. Vertippt? Drücke am Computer Strg+Z (Cmd+Z am Mac).'],
    ['Filtern und ausblenden', 'Die Menüs [Categorie] und [Priorità] oben zeigen nur die gewählten Blasen. Mit [Nascondi la bolla] im Aufgabenfenster verschwindet eine Aufgabe und kommt zurück, wann du willst. Solange findest du sie unter [Categorie], [Nascoste].'],
    ['Kategorien und Farben', 'Auf der Seite [Categorie] änderst du Namen und Farben oder nutzt eine fertige Vorlage. Tippe auf das Symbol, um es zu ändern. Unter [Aspetto] wählst du das Design: Bei [Essenziale] wechselt die Sonne oder der Mond oben den Hintergrund.'],
    ['Sprache ändern', 'Todubbles nutzt die Sprache des Geräts. Um eine andere zu wählen, tippe oben rechts auf das Zahnrad.'],
    ['Auf mehreren Geräten nutzen', 'Tippe unter [Archivio] auf [Collega un dispositivo] und scanne den QR-Code mit dem anderen Gerät, oder tippe dort auf [Ho già un codice]. Danach sind die Aufgaben überall gleich. Bewahre den Code gut auf: Damit stellst du sie auch wieder her, und wer ihn kennt, kann sie sehen.'],
    ['Jemandem eine Blase senden', 'Die andere Person öffnet [Archivio], tippt auf [Attiva] und gibt dir ihre ID. Öffne eine Blase, tippe auf [Invia a un\'altra persona…] und gib die ID ein. Sie bekommt eine Kopie und entscheidet, ob sie sie annimmt.'],
    ['Als App installieren', 'Computer: Öffne Todubbles in Chrome oder Edge, dann [Archivio] und [Installa].\nAndroid: Öffne in Chrome das Drei-Punkte-Menü und installiere die App oder füge sie zum Startbildschirm hinzu.\niPhone und iPad: Tippe in Safari auf Teilen und dann auf „Zum Home-Bildschirm“.'],
    ['Aufgaben nicht verlieren', 'Die Aufgaben liegen im Browser: Löschst du seine Daten, sind sie weg. Öffne ab und zu [Archivio] und tippe auf [Esporta], um eine Kopie zu sichern. Mit [Importa] holst du sie zurück.']
  ],
  ru: [
    ['Создать пузырь', 'Нажмите + в нижнем меню, напишите, что нужно сделать, и сохраните. Каждая задача становится пузырём. Чтобы изменить её, нажмите на пузырь. Кнопка + под значком категории сразу создаёт пузырь в этой группе.'],
    ['Размер и цвет', 'Цвет зависит от категории. Пузырь больше и ярче, если задача важная или срок близко. Пузыри с приоритетом [Super urgente] светятся.'],
    ['Шаги', 'Разбейте задачу на маленькие шаги: они появятся как пузыри внутри пузыря. Первый — самый большой. В окне задачи их порядок меняется перетаскиванием, а на доске нажмите на шаг, чтобы отметить его выполненным.'],
    ['Повторяющиеся задачи', 'Если у задачи есть срок, в её окне можно включить [Si ripete] и выбрать, как часто. После выполнения она сама переносится на следующий срок и остаётся в пункте [Nascoste], пока он не приблизится.'],
    ['Завершить задачу', 'Нажмите на кружок на пузыре. Задача перейдёт в раздел [Archivio], где её можно восстановить. Если вы ошиблись, на компьютере нажмите Ctrl+Z (Cmd+Z на Mac).'],
    ['Фильтры и скрытие', 'Меню [Categorie] и [Priorità] вверху показывают только выбранные пузыри. Если в окне задачи включить [Nascondi la bolla], она исчезнет и вернётся, когда вы захотите. А пока её можно найти в меню [Categorie], пункт [Nascoste].'],
    ['Категории и цвета', 'На странице [Categorie] можно менять названия и цвета или взять готовый набор. Чтобы сменить значок, нажмите на него. В разделе [Aspetto] выбирается вид: в варианте [Essenziale] солнце или луна вверху меняет фон.'],
    ['Сменить язык', 'Todubbles использует язык устройства. Чтобы выбрать другой, нажмите на шестерёнку справа вверху.'],
    ['Несколько устройств', 'В разделе [Archivio] нажмите [Collega un dispositivo] и отсканируйте QR-код другим устройством или нажмите на нём [Ho già un codice]. С этого момента задачи везде одни и те же. Храните код: он нужен и для восстановления задач, а тот, кто его знает, может их увидеть.'],
    ['Отправить пузырь другому', 'Другой человек открывает раздел [Archivio], нажимает [Attiva] и сообщает вам свой ID. Вы открываете пузырь, нажимаете [Invia a un\'altra persona…] и вводите ID. Он получит копию и решит, принять ли её.'],
    ['Установить как приложение', 'Компьютер: откройте Todubbles в Chrome или Edge, затем [Archivio] и [Installa].\nAndroid: в Chrome откройте меню с тремя точками и выберите установку приложения или добавление на главный экран.\niPhone и iPad: в Safari нажмите «Поделиться», затем «На экран „Домой“».'],
    ['Не потерять задачи', 'Задачи хранятся в браузере: если очистить его данные, они исчезнут. Время от времени открывайте раздел [Archivio] и нажимайте [Esporta], чтобы сохранить копию. Вернуть её можно кнопкой [Importa].']
  ],
  hi: [
    ['बबल बनाना', 'नीचे के मेन्यू में + पर टैप करें, लिखें कि क्या करना है और सेव करें। हर काम एक बबल बन जाता है। बदलने के लिए उस पर टैप करें। किसी श्रेणी के आइकन के नीचे वाले + से बबल सीधे उसी समूह में बनता है।'],
    ['आकार और रंग', 'रंग श्रेणी से तय होता है। काम ज़रूरी हो या समय-सीमा पास हो, तो बबल बड़ा और चटख दिखता है। [Super urgente] वाले बबल चमकते हैं।'],
    ['चरण', 'काम को छोटे चरणों में बाँटें: वे बबल के अंदर बबल बनकर दिखते हैं। पहला सबसे बड़ा होता है। काम की विंडो में उन्हें खींचकर क्रम बदलें; बोर्ड पर टैप करके उन्हें पूरा चिह्नित करें।'],
    ['दोहराए जाने वाले काम', 'काम की समय-सीमा हो, तो उसकी विंडो में [Si ripete] चालू करें और चुनें कि कितने समय में। पूरा करने पर वह अपने-आप अगली समय-सीमा पर चला जाता है और उसके पास आने तक [Nascoste] में रहता है।'],
    ['काम पूरा करना', 'बबल पर बने छोटे गोले पर टैप करें। काम [Archivio] में चला जाता है, जहाँ से आप उसे वापस ला सकते हैं। गलती हो जाए तो कंप्यूटर पर Ctrl+Z (Mac पर Cmd+Z) दबाएँ।'],
    ['फ़िल्टर करना और छिपाना', 'ऊपर के [Categorie] और [Priorità] मेन्यू सिर्फ़ चुने हुए बबल दिखाते हैं। काम की विंडो में [Nascondi la bolla] चुनने पर काम छिप जाता है और जब आप चाहें तब लौटता है। तब तक वह [Categorie] मेन्यू में [Nascoste] के नीचे मिलता है।'],
    ['श्रेणियाँ और रंग', '[Categorie] पेज पर नाम और रंग बदलें, या कोई तैयार प्रीसेट इस्तेमाल करें। आइकन बदलने के लिए उस पर टैप करें। [Aspetto] में रूप चुनें: [Essenziale] में ऊपर का सूरज या चाँद बैकग्राउंड बदलता है।'],
    ['भाषा बदलना', 'Todubbles डिवाइस की भाषा इस्तेमाल करता है। दूसरी भाषा चुनने के लिए ऊपर दाईं ओर गियर पर टैप करें।'],
    ['कई डिवाइस पर इस्तेमाल', '[Archivio] में [Collega un dispositivo] पर टैप करें और दूसरे डिवाइस से QR स्कैन करें, या वहाँ [Ho già un codice] पर टैप करें। इसके बाद काम हर जगह एक जैसे रहते हैं। कोड सँभालकर रखें: काम वापस पाने के लिए भी यही चाहिए, और जिसे यह पता है वह उन्हें देख सकता है।'],
    ['किसी को बबल भेजना', 'दूसरा व्यक्ति [Archivio] खोलकर [Attiva] पर टैप करता है और आपको अपनी ID देता है। आप कोई बबल खोलें, [Invia a un\'altra persona…] पर टैप करें और ID लिखें। उन्हें एक कॉपी मिलती है और वे तय करते हैं कि उसे स्वीकार करना है या नहीं।'],
    ['ऐप की तरह इंस्टॉल करना', 'कंप्यूटर: Todubbles को Chrome या Edge में खोलें, फिर [Archivio] और [Installa]।\nAndroid: Chrome में तीन बिंदुओं वाला मेन्यू खोलें और ऐप इंस्टॉल करना या होम स्क्रीन पर जोड़ना चुनें।\niPhone और iPad: Safari में “शेयर करें” पर टैप करें, फिर “होम स्क्रीन पर जोड़ें” चुनें।'],
    ['काम खोने से बचाना', 'काम ब्राउज़र में सेव रहते हैं: उसका डेटा मिटाने पर वे भी मिट जाते हैं। बीच-बीच में [Archivio] खोलकर [Esporta] पर टैप करें और एक कॉपी सेव करें। [Importa] से उसे वापस लाएँ।']
  ],
  ja: [
    ['バブルを作る', '下のメニューの「+」をタップし、やることを書いて保存します。タスクはそれぞれバブルになります。変更するには、バブルをタップします。カテゴリーのアイコンの下にある「+」なら、そのグループに直接作れます。'],
    ['大きさと色', '色はカテゴリーで決まります。大切なタスクや期限が近いタスクほど、バブルは大きく鮮やかになります。[Super urgente]のバブルは光ります。'],
    ['ステップ', 'タスクを小さなステップに分けると、バブルの中のバブルとして表示されます。最初のものがいちばん大きくなります。タスクの画面ではドラッグして並べ替え、ボードではタップして完了にします。'],
    ['繰り返すタスク', '期限のあるタスクは、タスクの画面で[Si ripete]をオンにして間隔を選べます。完了すると自動で次の期限に移り、期限が近づくまで[Nascoste]に入ります。'],
    ['完了する', 'バブルの小さな丸をタップします。タスクは[Archivio]に移り、そこから元に戻せます。間違えたときは、パソコンならCtrl+Z（MacではCmd+Z）で取り消せます。'],
    ['絞り込みと非表示', '上の[Categorie]と[Priorità]のメニューで、選んだバブルだけを表示できます。タスクの画面で[Nascondi la bolla]を選ぶと、タスクは消え、好きなときに戻ってきます。それまでは[Categorie]メニューの[Nascoste]にあります。'],
    ['カテゴリーと色', '[Categorie]のページで、名前や色を変えたり、用意されたプリセットを使ったりできます。アイコンをタップすると変更できます。[Aspetto]で見た目を選べます。[Essenziale]では、上の太陽か月で背景が切り替わります。'],
    ['言語を変える', 'Todubblesは端末の言語を使います。ほかの言語を選ぶには、右上の歯車をタップします。'],
    ['複数の端末で使う', '[Archivio]で[Collega un dispositivo]をタップし、もう一方の端末でQRコードを読み取るか、その端末で[Ho già un codice]をタップします。それ以降、どの端末でも同じタスクになります。コードは大切に保管してください。タスクを取り戻すのにも必要で、知っている人はタスクを見ることができます。'],
    ['だれかにバブルを送る', '相手が[Archivio]を開いて[Attiva]をタップし、あなたにIDを伝えます。あなたはバブルを開き、[Invia a un\'altra persona…]をタップしてIDを入力します。相手にはコピーが届き、受け取るかどうかを決めます。'],
    ['アプリとしてインストールする', 'パソコン: ChromeまたはEdgeでTodubblesを開き、[Archivio]から[Installa]を選びます。\nAndroid: Chromeで3つの点のメニューを開き、アプリのインストールまたはホーム画面への追加を選びます。\niPhoneとiPad: Safariで「共有」をタップし、「ホーム画面に追加」を選びます。'],
    ['タスクをなくさないために', 'タスクはブラウザーに保存されています。ブラウザーのデータを消すと、タスクも消えます。ときどき[Archivio]を開き、[Esporta]をタップしてコピーを保存しましょう。[Importa]で元に戻せます。']
  ],
  zh: [
    ['创建气泡', '点按底部菜单中的 +，写下要做的事并保存。每个任务都会变成一个气泡。要修改它，点按气泡即可。点按类别图标下方的 +，可直接在该组中创建。'],
    ['大小和颜色', '颜色由类别决定。任务越重要或截止时间越近，气泡就越大、越鲜艳。[Super urgente]的气泡会发光。'],
    ['步骤', '把任务分成小步骤：它们会显示为气泡中的气泡。第一个最大。在任务窗口中拖动可以调整顺序；在看板上点按可以标记为已完成。'],
    ['重复的任务', '如果任务有截止时间，可以在任务窗口中开启[Si ripete]并选择间隔。完成后，它会自动改到下一个截止时间，并留在[Nascoste]中，直到新的截止时间临近。'],
    ['完成任务', '点按气泡上的小圆圈。任务会移到[Archivio]，你可以在那里恢复它。如果点错了，在电脑上按 Ctrl+Z（Mac 上按 Cmd+Z）即可撤销。'],
    ['筛选和隐藏', '顶部的[Categorie]和[Priorità]菜单只显示你选择的气泡。在任务窗口中选择[Nascondi la bolla]，任务会消失，并在你希望的时候回来。在此期间，可以在[Categorie]菜单的[Nascoste]中找到它。'],
    ['类别和颜色', '在[Categorie]页面中可以更改名称和颜色，或使用现成的预设。点按图标即可更换。在[Aspetto]中选择外观：使用[Essenziale]时，点按顶部的太阳或月亮可切换背景。'],
    ['更改语言', 'Todubbles 使用设备的语言。要选择其他语言，请点按右上角的齿轮。'],
    ['在多台设备上使用', '在[Archivio]中点按[Collega un dispositivo]，用另一台设备扫描二维码，或在那台设备上点按[Ho già un codice]。之后，各处的任务都会保持一致。请保管好代码：找回任务也要靠它，而知道代码的人可以看到你的任务。'],
    ['给别人发送气泡', '对方打开[Archivio]，点按[Attiva]，并把自己的 ID 告诉你。你打开一个气泡，点按[Invia a un\'altra persona…]，然后输入 ID。对方会收到一份副本，并决定是否接受。'],
    ['安装为应用', '电脑：在 Chrome 或 Edge 中打开 Todubbles，然后进入[Archivio]，选择[Installa]。\nAndroid：在 Chrome 中打开三点菜单，选择安装应用或添加到主屏幕。\niPhone 和 iPad：在 Safari 中轻点“共享”，然后选择“添加到主屏幕”。'],
    ['避免丢失任务', '任务保存在浏览器中：如果清除浏览器数据，任务也会消失。请不时打开[Archivio]，点按[Esporta]保存一份副本。用[Importa]可以恢复。']
  ],
  ar: [
    ['إنشاء فقاعة', 'اضغط على + في القائمة السفلية، واكتب ما عليك فعله ثم احفظ. كل مهمة تصبح فقاعة. لتعديلها، اضغط عليها. وباستخدام + أسفل أيقونة الفئة تُنشئها مباشرة في تلك المجموعة.'],
    ['الحجم واللون', 'اللون يعتمد على الفئة. تكون الفقاعة أكبر وأزهى إذا كانت المهمة مهمة أو كان موعدها قريبًا. الفقاعات ذات الأولوية [Super urgente] تتوهج.'],
    ['الخطوات', 'قسّم المهمة إلى خطوات صغيرة: تظهر كفقاعات داخل الفقاعة. الأولى هي الأكبر. في نافذة المهمة اسحبها لتغيير ترتيبها، وعلى اللوحة اضغط عليها لوضع علامة مكتملة.'],
    ['المهام المتكررة', 'إذا كان للمهمة موعد، يمكنك في نافذتها تفعيل [Si ripete] واختيار المدة. عند إكمالها تنتقل تلقائيًا إلى الموعد التالي وتبقى ضمن [Nascoste] حتى يقترب.'],
    ['إكمال المهمة', 'اضغط على الدائرة الصغيرة على الفقاعة. تنتقل المهمة إلى [Archivio]، حيث يمكنك استعادتها. إذا أخطأت، فاضغط على الحاسوب Ctrl+Z (أو Cmd+Z على Mac).'],
    ['التصفية والإخفاء', 'تعرض قائمتا [Categorie] و[Priorità] في الأعلى الفقاعات التي تختارها فقط. باختيار [Nascondi la bolla] في نافذة المهمة تختفي المهمة وتعود متى تريد. وحتى ذلك الحين تجدها في قائمة [Categorie]، تحت [Nascoste].'],
    ['الفئات والألوان', 'في صفحة [Categorie] يمكنك تغيير الأسماء والألوان، أو استخدام مجموعة جاهزة. اضغط على الأيقونة لتغييرها. من [Aspetto] تختار الشكل: مع [Essenziale] تغيّر الشمس أو القمر في الأعلى الخلفية.'],
    ['تغيير اللغة', 'يستخدم Todubbles لغة الجهاز. لاختيار لغة أخرى، اضغط على الترس في أعلى اليسار.'],
    ['الاستخدام على عدة أجهزة', 'في [Archivio] اضغط على [Collega un dispositivo] وامسح رمز QR بالجهاز الآخر، أو اضغط هناك على [Ho già un codice]. من تلك اللحظة تكون المهام نفسها في كل مكان. احتفظ بالرمز: ستحتاج إليه أيضًا لاستعادتها، ومن يعرفه يستطيع رؤيتها.'],
    ['إرسال فقاعة إلى شخص', 'يفتح الشخص الآخر [Archivio] ويضغط على [Attiva] ويعطيك معرّفه. تفتح أنت فقاعة وتضغط على [Invia a un\'altra persona…] وتكتب المعرّف. يتلقى نسخة ويقرر قبولها أو لا.'],
    ['التثبيت كتطبيق', 'الحاسوب: افتح Todubbles في Chrome أو Edge، ثم [Archivio] و[Installa].\nAndroid: في Chrome افتح قائمة النقاط الثلاث واختر تثبيت التطبيق أو إضافته إلى الشاشة الرئيسية.\niPhone وiPad: في Safari اضغط على «مشاركة»، ثم «إضافة إلى الشاشة الرئيسية».'],
    ['عدم فقدان المهام', 'المهام محفوظة في المتصفح: إذا مسحت بياناته، اختفت. من حين إلى آخر افتح [Archivio] واضغط على [Esporta] لحفظ نسخة. وتستعيدها عبر [Importa].']
  ],
  ary: [
    ['كيفاش تصاوب فقاعة', 'ورك على + فالقائمة اللي لتحت، كتب شنو خاصك دير وسجّل. كل مهمة كتولي فقاعة. باش تبدّلها، ورك عليها. وبـ + اللي تحت الأيقونة ديال الصنف كتصاوبها نيشان فديك المجموعة.'],
    ['الكبر واللون', 'اللون على حساب الصنف. الفقاعة كتكون كبر ولونها حي إلا كانت المهمة مهمة ولا الأجل ديالها قريب. الفقاعات اللي هي [Super urgente] كيضويو.'],
    ['المراحل', 'قسّم المهمة لمراحل صغار: كيبانو فقاعات وسط الفقاعة. اللولة هي الكبيرة. فالنافذة ديال المهمة جرّهم باش تبدّل الترتيب، وفاللوحة ورك عليهم باش تعلّم بلي تكملو.'],
    ['المهام اللي كتعاود', 'إلا كان عند المهمة أجل، تقدر فالنافذة ديالها تشعّل [Si ripete] وتختار شحال من مدة. ملي تكملها كتمشي بوحدها للأجل الجاي، وكتبقى ف [Nascoste] حتى يقرب.'],
    ['تكمّل المهمة', 'ورك على الدويرة الصغيرة اللي فالفقاعة. المهمة كتمشي ل [Archivio]، ومن تما تقدر ترجّعها. إلا غلطتي، فالبيسي ورك على Ctrl+Z (ولا Cmd+Z ف Mac).'],
    ['تصفّي وتخبّي', 'القوائم [Categorie] و [Priorità] اللي لفوق كيبيّنو غير الفقاعات اللي ختاريتي. مع [Nascondi la bolla] فالنافذة ديال المهمة، كتخبّا المهمة وكترجع فوقاش ما بغيتي. ومن هنا لتما كتلقاها فالقائمة [Categorie]، تحت [Nascoste].'],
    ['الأصناف والألوان', 'فالصفحة [Categorie] تقدر تبدّل السميات والألوان، ولا تستعمل شي مجموعة واجدة. ورك على الأيقونة باش تبدّلها. ف [Aspetto] كتختار الشكل: مع [Essenziale]، الشمس ولا القمر اللي لفوق كيبدّل الخلفية.'],
    ['تبدّل اللغة', 'Todubbles كيستعمل اللغة ديال الجهاز. باش تختار لغة أخرى، ورك على الترس اللي لفوق على ليسر.'],
    ['تستعملو فبزاف ديال الأجهزة', 'ف [Archivio] ورك على [Collega un dispositivo] وسكاني QR بالجهاز الآخر، ولا ورك تما على [Ho già un codice]. من تما المهام كيوليو نفسهم فكل بلاصة. حافظ على الكود: غادي تحتاجو حتى باش ترجّعهم، واللي عارفو يقدر يشوفهم.'],
    ['تصيفط فقاعة لشي حد', 'الشخص الآخر كيحل [Archivio]، كيورك على [Attiva] وكيعطيك المعرّف ديالو. نتا حل شي فقاعة، ورك على [Invia a un\'altra persona…] وكتب المعرّف. كتوصلو نسخة وهو اللي كيقرر واش يقبلها.'],
    ['تثبّتو كتطبيق', 'البيسي: حل Todubbles ف Chrome ولا Edge، ومن بعد [Archivio] و [Installa].\nAndroid: ف Chrome حل القائمة ديال ثلاثة النقط وختار تثبيت التطبيق ولا زيادتو للشاشة الرئيسية.\niPhone و iPad: ف Safari ورك على «مشاركة»، ومن بعد «إضافة إلى الشاشة الرئيسية».'],
    ['ما تضيعش ليك المهام', 'المهام مسجلين فالمتصفح: إلا مسحتي المعطيات ديالو، كيمشيو. مرة مرة حل [Archivio] وورك على [Esporta] باش تسجّل نسخة. وترجّعها ب [Importa].']
  ]
};

const PRIVACY = {
  it: [
    ['In breve', 'Le tue attività restano sul tuo dispositivo. Passano online solo se colleghi più dispositivi o scambi bolle, e in quel caso sono cifrate: chi gestisce Todubbles non può leggerle. Niente pubblicità, statistiche o cookie di tracciamento.'],
    ['Chi gestisce l’app', 'Todubbles è gestita da TheAnonimaMacelleria, titolare del trattamento.'],
    ['Cosa resta sul dispositivo', 'Attività, categorie, filtri, la lingua scelta, il tuo ID, il codice segreto, il nome che usi per inviare e i contatti salvati. Sono nella memoria del browser: li elimini cancellando i dati del sito.'],
    ['Se colleghi dispositivi', 'Attività e categorie vengono copiate, cifrate, su Google Firebase (database in Europa). Senza il tuo codice non si possono leggere. Restano visibili a Google e a chi gestisce l’app solo dati tecnici: un identificativo anonimo del dispositivo, quante voci ci sono, quanto pesano e quando sono cambiate.'],
    ['Se scambi bolle', 'Attivando la ricezione, il tuo ID e una chiave pubblica vengono registrati online. Chi ti invia una bolla ti manda il testo, gli step, la priorità, il suo nome e il suo ID: tutto cifrato, leggibile solo da te. La bolla viene eliminata dal servizio quando la accetti o la rifiuti.'],
    ['Chi altro tratta i dati', 'GitHub ospita l’app e registra l’indirizzo IP di chi la apre, per sicurezza. Google fornisce il database e l’accesso anonimo, solo se usi le funzioni online: registra l’indirizzo IP e il tipo di browser, e lo conserva per qualche settimana. L’accesso anonimo è gestito negli Stati Uniti. Anche GitHub può trattare dati fuori dall’Unione europea.'],
    ['Perché e per quanto', 'I dati online servono solo a far funzionare le funzioni che hai attivato tu. La copia online resta finché non la elimini; una bolla senza risposta, finché non rispondi o disattivi la ricezione. L’identificativo anonimo del dispositivo può restare finché non ne chiedi l’eliminazione.'],
    ['Come eliminare tutto', 'In [Archivio] usa [Elimina copia online] e, per le bolle ricevute, [Disattiva]. Poi cancella i dati del sito dal browser. Se elimini prima quelli, conserva il codice: senza, la copia online non si può più ritrovare.'],
    ['I tuoi diritti', 'Puoi chiedere accesso, correzione, eliminazione, limitazione o copia dei tuoi dati, opporti al loro uso e rivolgerti al Garante per la protezione dei dati personali. I dati sono cifrati e senza nome: per trovarli può servire il tuo ID. Non mandare mai il codice segreto.']
  ],
  en: [
    ['In short', 'Your tasks stay on your device. They go online only if you link devices or exchange bubbles, and then they are encrypted: the people running Todubbles can’t read them. No ads, analytics or tracking cookies.'],
    ['Who runs the app', 'Todubbles is run by TheAnonimaMacelleria, the data controller.'],
    ['What stays on your device', 'Tasks, categories, filters, your chosen language, your ID, the secret code, the name you use when sending and your saved contacts. They are in the browser’s storage: clear the site’s data to delete them.'],
    ['If you link devices', 'Tasks and categories are copied, encrypted, to Google Firebase (database in Europe). They can’t be read without your code. Google and the app’s operator can only see technical data: an anonymous device identifier, how many items there are, their size and when they changed.'],
    ['If you exchange bubbles', 'When you turn on receiving, your ID and a public key are stored online. Whoever sends you a bubble sends its text, steps, priority, their name and their ID: all encrypted and readable only by you. The bubble is deleted from the service when you accept or decline it.'],
    ['Who else handles data', 'GitHub hosts the app and logs the IP address of anyone who opens it, for security. Google provides the database and anonymous sign-in, only if you use the online features: it logs the IP address and browser type and keeps them for a few weeks. Anonymous sign-in is processed in the United States. GitHub may also process data outside the European Union.'],
    ['Why and for how long', 'Online data is used only to run the features you turned on. The online copy stays until you delete it; an unanswered bubble stays until you reply or turn off receiving. The anonymous device identifier may remain until you ask for its deletion.'],
    ['How to delete everything', 'In [Archivio] use [Elimina copia online] and, for received bubbles, [Disattiva]. Then clear the site’s data in the browser. If you clear that first, keep the code: without it the online copy can’t be found again.'],
    ['Your rights', 'You can ask for access, correction, deletion, restriction or a copy of your data, object to its use, and contact your data protection authority. The data is encrypted and nameless: your ID may be needed to find it. Never send your secret code.']
  ],
  es: [
    ['En resumen', 'Tus tareas se quedan en tu dispositivo. Solo pasan por internet si vinculas dispositivos o intercambias burbujas, y entonces van cifradas: quien gestiona Todubbles no puede leerlas. Sin publicidad, estadísticas ni cookies de seguimiento.'],
    ['Quién gestiona la app', 'Todubbles la gestiona TheAnonimaMacelleria, responsable del tratamiento.'],
    ['Qué se queda en el dispositivo', 'Tareas, categorías, filtros, el idioma elegido, tu ID, el código secreto, el nombre que usas al enviar y los contactos guardados. Están en la memoria del navegador: se eliminan borrando los datos del sitio.'],
    ['Si vinculas dispositivos', 'Las tareas y categorías se copian, cifradas, en Google Firebase (base de datos en Europa). Sin tu código no se pueden leer. Google y quien gestiona la app solo ven datos técnicos: un identificador anónimo del dispositivo, cuántos elementos hay, su tamaño y cuándo cambiaron.'],
    ['Si intercambias burbujas', 'Al activar la recepción, tu ID y una clave pública se guardan en línea. Quien te envía una burbuja manda el texto, los pasos, la prioridad, su nombre y su ID: todo cifrado y legible solo por ti. La burbuja se elimina del servicio cuando la aceptas o la rechazas.'],
    ['Quién más trata los datos', 'GitHub aloja la app y registra la dirección IP de quien la abre, por seguridad. Google proporciona la base de datos y el acceso anónimo, solo si usas las funciones en línea: registra la dirección IP y el tipo de navegador, y los conserva unas semanas. El acceso anónimo se gestiona en Estados Unidos. GitHub también puede tratar datos fuera de la Unión Europea.'],
    ['Para qué y cuánto tiempo', 'Los datos en línea solo sirven para las funciones que has activado. La copia en línea se queda hasta que la eliminas; una burbuja sin respuesta, hasta que respondes o desactivas la recepción. El identificador anónimo del dispositivo puede quedarse hasta que pidas su eliminación.'],
    ['Cómo eliminarlo todo', 'En [Archivio] usa [Elimina copia online] y, para las burbujas recibidas, [Disattiva]. Después borra los datos del sitio en el navegador. Si los borras antes, guarda el código: sin él no se puede volver a encontrar la copia en línea.'],
    ['Tus derechos', 'Puedes pedir acceso, corrección, eliminación, limitación o copia de tus datos, oponerte a su uso y acudir a tu autoridad de protección de datos. Los datos están cifrados y sin nombre: puede hacer falta tu ID para encontrarlos. No envíes nunca el código secreto.']
  ],
  fr: [
    ['En bref', 'Vos tâches restent sur votre appareil. Elles ne passent en ligne que si vous reliez des appareils ou échangez des bulles, et elles sont alors chiffrées : les personnes qui gèrent Todubbles ne peuvent pas les lire. Pas de publicité, de statistiques ni de cookies de suivi.'],
    ['Qui gère l’application', 'Todubbles est gérée par TheAnonimaMacelleria, responsable du traitement.'],
    ['Ce qui reste sur l’appareil', 'Tâches, catégories, filtres, la langue choisie, votre ID, le code secret, le nom utilisé pour l’envoi et les contacts enregistrés. Ils sont dans la mémoire du navigateur : effacez les données du site pour les supprimer.'],
    ['Si vous reliez des appareils', 'Les tâches et catégories sont copiées, chiffrées, sur Google Firebase (base de données en Europe). Sans votre code, elles sont illisibles. Google et le gestionnaire de l’application ne voient que des données techniques : un identifiant anonyme de l’appareil, le nombre d’éléments, leur taille et la date de modification.'],
    ['Si vous échangez des bulles', 'Quand vous activez la réception, votre ID et une clé publique sont enregistrés en ligne. La personne qui vous envoie une bulle transmet le texte, les étapes, la priorité, son nom et son ID : tout est chiffré et lisible par vous seul. La bulle est supprimée du service quand vous l’acceptez ou la refusez.'],
    ['Qui d’autre traite les données', 'GitHub héberge l’application et enregistre l’adresse IP des visiteurs, pour la sécurité. Google fournit la base de données et l’accès anonyme, seulement si vous utilisez les fonctions en ligne : il enregistre l’adresse IP et le type de navigateur, conservés quelques semaines. L’accès anonyme est traité aux États-Unis. GitHub peut aussi traiter des données hors de l’Union européenne.'],
    ['Pourquoi et combien de temps', 'Les données en ligne servent uniquement aux fonctions que vous avez activées. La copie en ligne reste jusqu’à ce que vous la supprimiez ; une bulle sans réponse, jusqu’à votre réponse ou la désactivation de la réception. L’identifiant anonyme de l’appareil peut rester jusqu’à ce que vous demandiez sa suppression.'],
    ['Comment tout supprimer', 'Dans [Archivio], utilisez [Elimina copia online] et, pour les bulles reçues, [Disattiva]. Effacez ensuite les données du site dans le navigateur. Si vous le faites avant, gardez le code : sans lui, la copie en ligne est introuvable.'],
    ['Vos droits', 'Vous pouvez demander l’accès, la correction, la suppression, la limitation ou une copie de vos données, vous opposer à leur usage et saisir votre autorité de protection des données. Les données sont chiffrées et sans nom : votre ID peut être nécessaire pour les retrouver. N’envoyez jamais le code secret.']
  ],
  de: [
    ['Kurz gesagt', 'Deine Aufgaben bleiben auf deinem Gerät. Online gehen sie nur, wenn du Geräte verbindest oder Blasen austauschst, und dann verschlüsselt: Wer Todubbles betreibt, kann sie nicht lesen. Keine Werbung, keine Statistiken, keine Tracking-Cookies.'],
    ['Wer die App betreibt', 'Todubbles wird von TheAnonimaMacelleria betrieben, dem Verantwortlichen für die Datenverarbeitung.'],
    ['Was auf dem Gerät bleibt', 'Aufgaben, Kategorien, Filter, die gewählte Sprache, deine ID, der geheime Code, dein Name beim Senden und gespeicherte Kontakte. Sie liegen im Speicher des Browsers: Lösche die Websitedaten, um sie zu entfernen.'],
    ['Wenn du Geräte verbindest', 'Aufgaben und Kategorien werden verschlüsselt zu Google Firebase kopiert (Datenbank in Europa). Ohne deinen Code sind sie nicht lesbar. Google und der Betreiber sehen nur technische Daten: eine anonyme Gerätekennung, wie viele Einträge es gibt, wie groß sie sind und wann sie geändert wurden.'],
    ['Wenn du Blasen austauschst', 'Aktivierst du den Empfang, werden deine ID und ein öffentlicher Schlüssel online gespeichert. Wer dir eine Blase sendet, übermittelt Text, Schritte, Priorität, Namen und ID: alles verschlüsselt und nur für dich lesbar. Die Blase wird beim Annehmen oder Ablehnen vom Dienst gelöscht.'],
    ['Wer sonst Daten verarbeitet', 'GitHub stellt die App bereit und speichert aus Sicherheitsgründen die IP-Adresse aller Besucher. Google liefert die Datenbank und die anonyme Anmeldung, nur wenn du die Online-Funktionen nutzt: IP-Adresse und Browsertyp werden einige Wochen gespeichert. Die anonyme Anmeldung wird in den USA verarbeitet. Auch GitHub kann Daten außerhalb der EU verarbeiten.'],
    ['Wozu und wie lange', 'Online-Daten dienen nur den Funktionen, die du aktiviert hast. Die Online-Kopie bleibt, bis du sie löschst; eine unbeantwortete Blase, bis du antwortest oder den Empfang ausschaltest. Die anonyme Gerätekennung kann bestehen bleiben, bis du ihre Löschung verlangst.'],
    ['Alles löschen', 'Nutze unter [Archivio] [Elimina copia online] und für empfangene Blasen [Disattiva]. Lösche dann die Websitedaten im Browser. Machst du das zuerst, bewahre den Code auf: Ohne ihn lässt sich die Online-Kopie nicht mehr finden.'],
    ['Deine Rechte', 'Du kannst Auskunft, Berichtigung, Löschung, Einschränkung oder eine Kopie deiner Daten verlangen, der Nutzung widersprechen und dich an deine Datenschutzbehörde wenden. Die Daten sind verschlüsselt und ohne Namen: Zum Auffinden kann deine ID nötig sein. Sende nie den geheimen Code.']
  ],
  ru: [
    ['Коротко', 'Ваши задачи остаются на вашем устройстве. Они попадают в интернет, только если вы связываете устройства или обмениваетесь пузырями, и тогда они зашифрованы: те, кто управляет Todubbles, не могут их прочитать. Никакой рекламы, статистики и отслеживающих cookie.'],
    ['Кто управляет приложением', 'Приложением Todubbles управляет TheAnonimaMacelleria, оператор (контролёр) персональных данных.'],
    ['Что остаётся на устройстве', 'Задачи, категории, фильтры, выбранный язык, ваш ID, секретный код, имя, которое вы используете при отправке, и сохранённые контакты. Они хранятся в памяти браузера: чтобы удалить их, очистите данные сайта.'],
    ['Если вы связываете устройства', 'Задачи и категории копируются в зашифрованном виде в Google Firebase (база данных в Европе). Без вашего кода прочитать их нельзя. Google и те, кто управляет приложением, видят только технические данные: анонимный идентификатор устройства, количество записей, их размер и время изменения.'],
    ['Если вы обмениваетесь пузырями', 'При включении приёма ваш ID и открытый ключ сохраняются онлайн. Тот, кто отправляет вам пузырь, передаёт его текст, шаги, приоритет, своё имя и свой ID: всё это зашифровано, и прочитать это можете только вы. Пузырь удаляется из сервиса, когда вы его принимаете или отклоняете.'],
    ['Кто ещё обрабатывает данные', 'GitHub размещает приложение и в целях безопасности записывает IP-адрес каждого, кто его открывает. Google предоставляет базу данных и анонимный вход, только если вы пользуетесь онлайн-функциями: он записывает IP-адрес и тип браузера и хранит их несколько недель. Анонимный вход обрабатывается в США. GitHub также может обрабатывать данные за пределами Европейского союза.'],
    ['Зачем и как долго', 'Данные онлайн нужны только для работы функций, которые вы включили. Онлайн-копия хранится, пока вы её не удалите; пузырь без ответа — пока вы не ответите или не выключите приём. Анонимный идентификатор устройства может храниться, пока вы не попросите его удалить.'],
    ['Как удалить всё', 'В разделе [Archivio] используйте [Elimina copia online], а для полученных пузырей — [Disattiva]. Затем очистите данные сайта в браузере. Если вы сначала очистите их, сохраните код: без него онлайн-копию уже не найти.'],
    ['Ваши права', 'Вы можете запросить доступ к своим данным, их исправление, удаление, ограничение обработки или копию, возразить против их использования и обратиться в орган по защите данных. Данные зашифрованы и не содержат имени: чтобы их найти, может понадобиться ваш ID. Никогда не отправляйте секретный код.']
  ],
  hi: [
    ['संक्षेप में', 'आपके काम आपके डिवाइस पर ही रहते हैं। वे ऑनलाइन तभी जाते हैं जब आप डिवाइस जोड़ते हैं या बबल भेजते-पाते हैं, और तब वे एन्क्रिप्टेड होते हैं: Todubbles चलाने वाले उन्हें नहीं पढ़ सकते। कोई विज्ञापन, आँकड़े या ट्रैकिंग कुकी नहीं।'],
    ['ऐप कौन चलाता है', 'Todubbles को TheAnonimaMacelleria चलाता है, जो डेटा नियंत्रक है।'],
    ['डिवाइस पर क्या रहता है', 'काम, श्रेणियाँ, फ़िल्टर, चुनी हुई भाषा, आपकी ID, गुप्त कोड, भेजते समय इस्तेमाल किया गया नाम और सेव किए गए संपर्क। ये ब्राउज़र की मेमोरी में रहते हैं: इन्हें हटाने के लिए साइट का डेटा मिटाएँ।'],
    ['अगर आप डिवाइस जोड़ते हैं', 'काम और श्रेणियाँ एन्क्रिप्ट होकर Google Firebase (यूरोप में डेटाबेस) पर कॉपी होती हैं। आपके कोड के बिना उन्हें पढ़ा नहीं जा सकता। Google और ऐप चलाने वालों को सिर्फ़ तकनीकी डेटा दिखता है: डिवाइस की एक अनाम पहचान, कितनी चीज़ें हैं, उनका आकार और वे कब बदलीं।'],
    ['अगर आप बबल भेजते-पाते हैं', 'बबल पाना चालू करने पर आपकी ID और एक सार्वजनिक कुंजी ऑनलाइन दर्ज होती है। बबल भेजने वाला उसका टेक्स्ट, चरण, प्राथमिकता, अपना नाम और अपनी ID भेजता है: सब कुछ एन्क्रिप्टेड, जिसे सिर्फ़ आप पढ़ सकते हैं। स्वीकार या अस्वीकार करने पर बबल सेवा से हटा दिया जाता है।'],
    ['डेटा और कौन सँभालता है', 'GitHub ऐप को होस्ट करता है और सुरक्षा के लिए उसे खोलने वालों का IP पता दर्ज करता है। Google डेटाबेस और अनाम साइन-इन देता है, सिर्फ़ तब जब आप ऑनलाइन सुविधाएँ इस्तेमाल करें: वह IP पता और ब्राउज़र का प्रकार दर्ज करता है और कुछ हफ़्तों तक रखता है। अनाम साइन-इन अमेरिका में प्रोसेस होता है। GitHub भी यूरोपीय संघ के बाहर डेटा प्रोसेस कर सकता है।'],
    ['क्यों और कब तक', 'ऑनलाइन डेटा सिर्फ़ उन सुविधाओं को चलाने के लिए है जो आपने चालू की हैं। ऑनलाइन कॉपी तब तक रहती है जब तक आप उसे न हटाएँ; बिना जवाब वाला बबल तब तक, जब तक आप जवाब न दें या बबल पाना बंद न करें। डिवाइस की अनाम पहचान तब तक रह सकती है जब तक आप उसे हटाने को न कहें।'],
    ['सब कुछ कैसे हटाएँ', '[Archivio] में [Elimina copia online] और पाए गए बबल के लिए [Disattiva] इस्तेमाल करें। फिर ब्राउज़र से साइट का डेटा मिटाएँ। अगर पहले डेटा मिटाएँ, तो कोड सँभालकर रखें: उसके बिना ऑनलाइन कॉपी फिर नहीं मिल सकती।'],
    ['आपके अधिकार', 'आप अपने डेटा को देखने, सुधारने, हटाने, सीमित करने या उसकी कॉपी पाने का अनुरोध कर सकते हैं, उसके इस्तेमाल पर आपत्ति कर सकते हैं और अपने डेटा सुरक्षा प्राधिकरण से संपर्क कर सकते हैं। डेटा एन्क्रिप्टेड और बिना नाम का है: उसे ढूँढने के लिए आपकी ID चाहिए हो सकती है। गुप्त कोड कभी न भेजें।']
  ],
  ja: [
    ['概要', 'タスクはあなたの端末に残ります。オンラインに送られるのは、端末をつなぐ場合やバブルをやり取りする場合だけで、そのときは暗号化されます。Todubblesの運営者は読むことができません。広告、統計、追跡用Cookieはありません。'],
    ['アプリの運営者', 'TodubblesはTheAnonimaMacelleriaが運営し、個人データの管理者を務めます。'],
    ['端末に残るもの', 'タスク、カテゴリー、フィルター、選んだ言語、あなたのID、秘密のコード、送信時に使う名前、保存した連絡先。これらはブラウザーに保存されています。サイトのデータを消すと削除されます。'],
    ['端末をつなぐ場合', 'タスクとカテゴリーは暗号化され、Google Firebase（ヨーロッパにあるデータベース）にコピーされます。あなたのコードがなければ読めません。Googleとアプリの運営者に見えるのは技術的なデータだけです。端末の匿名の識別子、項目の数、その大きさ、変更された日時です。'],
    ['バブルをやり取りする場合', '受け取りをオンにすると、あなたのIDと公開鍵がオンラインに登録されます。バブルを送る人は、内容、ステップ、優先度、自分の名前とIDを送ります。すべて暗号化され、読めるのはあなただけです。受け取るか断ると、バブルはサービスから削除されます。'],
    ['ほかにデータを扱う者', 'GitHubはアプリを公開し、安全のために、開いた人のIPアドレスを記録します。Googleは、オンライン機能を使う場合にだけ、データベースと匿名ログインを提供します。IPアドレスとブラウザーの種類を記録し、数週間保存します。匿名ログインはアメリカ合衆国で処理されます。GitHubも欧州連合の外でデータを処理することがあります。'],
    ['目的と期間', 'オンラインのデータは、あなたがオンにした機能を動かすためだけに使います。オンラインのコピーは、あなたが削除するまで残ります。返事をしていないバブルは、返事をするか受け取りをオフにするまで残ります。端末の匿名の識別子は、削除を依頼するまで残ることがあります。'],
    ['すべてを削除する方法', '[Archivio]で[Elimina copia online]を使い、受け取ったバブルについては[Disattiva]を使います。そのあと、ブラウザーでサイトのデータを消します。先にデータを消す場合は、コードを保管してください。コードがないと、オンラインのコピーを見つけられなくなります。'],
    ['あなたの権利', '自分のデータについて、開示、訂正、削除、利用の制限、コピーの提供を求めたり、利用に異議を唱えたり、お住まいの地域のデータ保護機関に相談したりできます。データは暗号化され、名前がないため、見つけるのにあなたのIDが必要になることがあります。秘密のコードは絶対に送らないでください。']
  ],
  zh: [
    ['简要说明', '你的任务保存在你的设备上。只有在你连接多台设备或互发气泡时才会经过网络，而且会加密：Todubbles 的运营者无法读取。没有广告、统计或跟踪 Cookie。'],
    ['应用由谁运营', 'Todubbles 由 TheAnonimaMacelleria 运营，它是个人数据的控制者。'],
    ['保存在设备上的内容', '任务、类别、筛选条件、所选语言、你的 ID、秘密代码、发送时使用的名字以及保存的联系人。它们保存在浏览器的存储空间中：清除网站数据即可删除。'],
    ['如果你连接设备', '任务和类别会加密后复制到 Google Firebase（位于欧洲的数据库）。没有你的代码就无法读取。Google 和应用运营者只能看到技术数据：设备的匿名标识符、条目数量、大小以及更改时间。'],
    ['如果你互发气泡', '开启接收后，你的 ID 和一个公钥会在线登记。给你发送气泡的人会发送内容、步骤、优先级、自己的名字和 ID：全部加密，只有你能读取。你接受或拒绝后，气泡会从服务中删除。'],
    ['还有谁处理数据', 'GitHub 托管此应用，并出于安全原因记录打开者的 IP 地址。只有在你使用在线功能时，Google 才提供数据库和匿名登录：它会记录 IP 地址和浏览器类型，并保存数周。匿名登录在美国处理。GitHub 也可能在欧盟以外处理数据。'],
    ['目的和期限', '在线数据只用于运行你开启的功能。在线副本会保留到你删除为止；未回复的气泡会保留到你回复或关闭接收为止。设备的匿名标识符可能会保留到你要求删除为止。'],
    ['如何删除全部数据', '在[Archivio]中使用[Elimina copia online]；对于收到的气泡，使用[Disattiva]。然后在浏览器中清除网站数据。如果先清除数据，请保留代码：没有代码就无法再找到在线副本。'],
    ['你的权利', '你可以要求访问、更正、删除、限制处理你的数据或获取副本，也可以反对使用这些数据，并向当地的数据保护机构投诉。数据经过加密且不含姓名：要找到它们，可能需要你的 ID。切勿发送秘密代码。']
  ],
  ar: [
    ['باختصار', 'تبقى مهامك على جهازك. لا تمر عبر الإنترنت إلا إذا ربطت عدة أجهزة أو تبادلت الفقاعات، وعندها تكون مشفّرة: لا يستطيع القائمون على Todubbles قراءتها. لا إعلانات ولا إحصاءات ولا ملفات تعريف ارتباط للتتبع.'],
    ['من يدير التطبيق', 'يدير Todubbles جهة TheAnonimaMacelleria، وهي المسؤولة عن معالجة البيانات.'],
    ['ما يبقى على الجهاز', 'المهام والفئات وعوامل التصفية واللغة المختارة ومعرّفك والرمز السري والاسم الذي تستخدمه عند الإرسال وجهات الاتصال المحفوظة. توجد في ذاكرة المتصفح: لحذفها امسح بيانات الموقع.'],
    ['إذا ربطت أجهزة', 'تُنسخ المهام والفئات مشفّرة إلى Google Firebase (قاعدة بيانات في أوروبا). لا يمكن قراءتها بدون رمزك. لا ترى Google والقائمون على التطبيق إلا بيانات تقنية: معرّف مجهول للجهاز وعدد العناصر وحجمها ووقت تغييرها.'],
    ['إذا تبادلت الفقاعات', 'عند تفعيل الاستقبال يُسجَّل معرّفك ومفتاح عام على الإنترنت. من يرسل إليك فقاعة يرسل نصها وخطواتها وأولويتها واسمه ومعرّفه: كل ذلك مشفّر ولا يقرؤه سواك. تُحذف الفقاعة من الخدمة عندما تقبلها أو ترفضها.'],
    ['من يعالج البيانات أيضًا', 'تستضيف GitHub التطبيق وتسجل عنوان IP لمن يفتحه لأسباب أمنية. توفر Google قاعدة البيانات وتسجيل الدخول المجهول، فقط إذا استخدمت الميزات عبر الإنترنت: تسجل عنوان IP ونوع المتصفح وتحتفظ بهما بضعة أسابيع. تتم معالجة تسجيل الدخول المجهول في الولايات المتحدة. وقد تعالج GitHub أيضًا بيانات خارج الاتحاد الأوروبي.'],
    ['لماذا وإلى متى', 'تُستخدم البيانات على الإنترنت فقط لتشغيل الميزات التي فعّلتها. تبقى النسخة على الإنترنت حتى تحذفها، وتبقى الفقاعة التي لم ترد عليها حتى ترد أو توقف الاستقبال. قد يبقى المعرّف المجهول للجهاز حتى تطلب حذفه.'],
    ['كيف تحذف كل شيء', 'في [Archivio] استخدم [Elimina copia online]، وللفقاعات المستلمة [Disattiva]. ثم امسح بيانات الموقع من المتصفح. إذا مسحتها أولًا فاحتفظ بالرمز: بدونه لا يمكن العثور على النسخة مجددًا.'],
    ['حقوقك', 'يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو حذفها أو تقييد معالجتها أو الحصول على نسخة منها، والاعتراض على استخدامها، والتوجه إلى هيئة حماية البيانات في بلدك. البيانات مشفّرة وبلا اسم: قد يلزم معرّفك للعثور عليها. لا ترسل الرمز السري أبدًا.']
  ]
};
// In marocchino l'informativa resta in arabo standard, la lingua usata per i testi legali
PRIVACY.ary = PRIVACY.ar;
