
"use strict";

/* ==========================================================
   W.LABOR – WAHRNEHMUNGSLABOR 2.0

   Der Mensch ist kein Bug.

   Technische Hochschule Brandenburg
   Master Medieninformatik
   Wahrnehmungs- und Medienpsychologie

   JavaScript-Steuerung der interaktiven Ausstellung

   01. Navigation
   02. Augenlabor
   03. Motorik
   04. Aufmerksamkeit
   05. Hören
   06. Nachrichten
   07. Kontrast-TÜV
   08. Fake News
   09. Software-Werkstatt
   10. Entwickler-TÜV
   11. Zurücksetzen und Initialisierung
========================================================== */


/* ==========================================================
   01. ALLGEMEINE HILFSFUNKTIONEN
========================================================== */

const $ = (selector) => document.querySelector(selector);

const $$ = (selector) =>
    Array.from(document.querySelectorAll(selector));


function setText(selector, text) {

    const element = $(selector);

    if (element) {
        element.textContent = text;
    }

}


function setResult(selector, text, state = "") {

    const element = $(selector);

    if (!element) {
        return;
    }

    element.textContent = text;

    element.classList.remove(
        "good",
        "bad",
        "success",
        "error",
        "ok",
        "fail"
    );

    if (state) {
        element.classList.add(state);
    }

}


function formatNumber(number, digits = 2) {

    return number.toLocaleString("de-DE", {

        minimumFractionDigits: digits,
        maximumFractionDigits: digits

    });

}


function scrollToElement(element) {

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    element.scrollIntoView({

        behavior: reducedMotion ? "instant" : "smooth",
        block: "start"

    });

}


/* ==========================================================
   02. PROFESSOR PINGUIN

   Wissenschaftlich interessiert.
   Technisch gelegentlich enttäuscht.
========================================================== */

const penguinComments = [

    "Hellgraue Schrift auf hellgrauem Hintergrund. " +
    "Mutig. Nicht sinnvoll, aber mutig.",

    "Ein Button sollte kein Präzisionsinstrument sein. " +
    "Wir entwickeln Software, keine Mikrochirurgie.",

    "Ein Newsletter während einer Terminbuchung? " +
    "Natürlich. Was könnte wichtiger sein?",

    "Wenn alle gleichzeitig reden, hilft auch " +
    "eine lautere Durchsage nicht unbedingt weiter.",

    "Die Quelle ist vorhanden. Man benötigt lediglich " +
    "eine Lupe und eine gewisse Abenteuerlust.",

    "Das Designteam nennt es dezent. " +
    "Der Kontrastrechner nennt es durchgefallen.",

    "Nur weil jemand etwas teilt, bedeutet das nicht, " +
    "dass er es auch glaubt.",

    "Sechs Reparaturen. Kein einziger Mensch muss " +
    "dafür ausgetauscht werden. Erstaunlich.",

    "Willkommen beim Entwickler-TÜV. " +
    "Die Prüfung ist kostenlos. Schlechte Software nicht."

];


/* ==========================================================
   03. NAVIGATION ZWISCHEN DEN STATIONEN
========================================================== */

const exhibition = $("#ausstellung");
const laboratory = $("#labor");

const stations = $$(".station");
const stationButtons = $$("[data-tab]");
const openButtons = $$("[data-open]");

let currentStation = 0;
let lastExhibitionButton = null;


/* ----------------------------------------------------------
   Station öffnen
---------------------------------------------------------- */

function openStation(index) {

    if (index < 0 || index >= stations.length) {
        return;
    }

    stopAudio(false);

    currentStation = index;

    exhibition.hidden = true;
    laboratory.hidden = false;


    /* Nur die ausgewählte Station anzeigen */

    stations.forEach((station, stationIndex) => {

        station.hidden = stationIndex !== index;

    });


    /* Aktive Navigation kennzeichnen */

    stationButtons.forEach((button) => {

        const isActive =
            Number(button.dataset.tab) === index;

        button.classList.toggle("active", isActive);

        if (isActive) {

            button.setAttribute("aria-current", "true");

        } else {

            button.removeAttribute("aria-current");

        }

    });


    /* Fortschrittsanzeige aktualisieren */

    const stationNumber = String(index + 1)
        .padStart(2, "0");

    setText(
        "#progress",
        `STATION ${stationNumber} / 09`
    );


    /* Professor Pinguin aktualisieren */

    setText(
        "#penguinComment",
        penguinComments[index]
    );


    /* Untere Navigation */

    $("#prev").disabled = index === 0;

    $("#next").textContent =
        index === stations.length - 1
            ? "Zur Ausstellung →"
            : "Nächste Station →";


    /* Tastaturfokus auf die Stationsüberschrift */

    const heading = stations[index].querySelector("h2");

    if (heading) {

        heading.focus({

            preventScroll: true

        });

    }

    scrollToElement(laboratory);

}


/* ----------------------------------------------------------
   Zur Ausstellung zurückkehren
---------------------------------------------------------- */

function showExhibition() {

    stopAudio(false);

    laboratory.hidden = true;
    exhibition.hidden = false;

    if (lastExhibitionButton) {

        lastExhibitionButton.focus({

            preventScroll: true

        });

    }

    scrollToElement(exhibition);

}


/* ----------------------------------------------------------
   Event-Listener der Navigation
---------------------------------------------------------- */

openButtons.forEach((button) => {

    button.addEventListener("click", () => {

        lastExhibitionButton = button;

        openStation(
            Number(button.dataset.open)
        );

    });

});


stationButtons.forEach((button) => {

    button.addEventListener("click", () => {

        openStation(
            Number(button.dataset.tab)
        );

    });

});


$("#backToExhibition").addEventListener(
    "click",
    showExhibition
);


$("#prev").addEventListener("click", () => {

    openStation(currentStation - 1);

});


$("#next").addEventListener("click", () => {

    if (currentStation === stations.length - 1) {

        showExhibition();

    } else {

        openStation(currentStation + 1);

    }

});


/* Hauptnavigation bleibt auch im Labor verwendbar */

$$('a[href="#ausstellung"]').forEach((link) => {

    link.addEventListener("click", (event) => {

        event.preventDefault();

        showExhibition();

    });

});


$$('a[href="#wissen"], a[href="#start"]').forEach((link) => {

    link.addEventListener("click", () => {

        stopAudio(false);

    });

});


/* ==========================================================
   04. KONTRASTBERECHNUNG NACH WCAG

   Diese Funktionen werden in mehreren Stationen verwendet.

   Grundlage:
   Relative Luminanz und Kontrastverhältnis nach WCAG.
========================================================== */

function hexToRgb(hex) {

    const cleanHex = hex.replace("#", "");

    const value = parseInt(cleanHex, 16);

    return {

        r: (value >> 16) & 255,
        g: (value >> 8) & 255,
        b: value & 255

    };

}


function linearizeColor(value) {

    const channel = value / 255;

    return channel <= 0.04045

        ? channel / 12.92

        : Math.pow(
            (channel + 0.055) / 1.055,
            2.4
        );

}


function relativeLuminance(hex) {

    const rgb = hexToRgb(hex);

    return (

        0.2126 * linearizeColor(rgb.r) +

        0.7152 * linearizeColor(rgb.g) +

        0.0722 * linearizeColor(rgb.b)

    );

}


function calculateContrast(foreground, background) {

    const luminance1 =
        relativeLuminance(foreground);

    const luminance2 =
        relativeLuminance(background);

    const lighter =
        Math.max(luminance1, luminance2);

    const darker =
        Math.min(luminance1, luminance2);

    return (

        (lighter + 0.05) /
        (darker + 0.05)

    );

}


/* ==========================================================
   05. STATION 01 – DAS AUGENLABOR

   Die Filter stellen vereinfachte visuelle Hürden dar.
   Sie sind keine medizinisch validierten Simulationen.
========================================================== */

const visionSize = $("#size");
const visionStrong = $("#strong");
const visionEffect = $("#effect");
const visionIntensity = $("#intensity");

const visionContent = $("#visionContent");
const appointment = $("#appointment");
const visionOverlay = $("#overlay");


function updateVision() {

    const size = Number(visionSize.value);

    const intensity =
        Number(visionIntensity.value);

    const effect = visionEffect.value;

    const improved = visionStrong.checked;


    /* Schriftgröße */

    appointment.style.fontSize = `${size}px`;

    setText("#sizeOut", size);


    /* Kontrast */

    const foreground = improved

        ? "#17324d"

        : "#a9b0b8";

    appointment.style.color = foreground;


    /* Filter zunächst entfernen */

    visionContent.classList.remove("blur");

    visionOverlay.classList.remove(
        "central",
        "outer",
        "glare"
    );


    /* Filterstärke */

    setText("#intensityOut", intensity);

    visionIntensity.disabled = effect === "none";

    visionContent.style.setProperty(

        "--blur-strength",

        `${intensity / 10}px`

    );

    visionOverlay.style.setProperty(

        "--filter-opacity",

        intensity / 100

    );


    /* Ausgewählten Filter anwenden */

    if (effect === "blur") {

        visionContent.classList.add("blur");

    } else if (

        effect === "central" ||
        effect === "outer" ||
        effect === "glare"

    ) {

        visionOverlay.classList.add(effect);

    }


    /* Rechnerischer Textkontrast ohne Sehfilter */

    const ratio = calculateContrast(
        foreground,
        "#f3f6f8"
    );


    /* Großer, normal gewichteter Text ab 24 CSS-Pixel */

    const threshold = size >= 24 ? 3 : 4.5;

    const passed = ratio >= threshold;

    let message =

        `Textkontrast: ${formatNumber(ratio)} : 1. `;


    if (passed) {

        message +=

            "Der rechnerische Mindestkontrast nach " +
            "WCAG 1.4.3 wird für diese Textgröße erreicht.";

    } else {

        message +=

            "Der rechnerische Mindestkontrast nach " +
            "WCAG 1.4.3 wird nicht erreicht.";

    }


    if (effect !== "none" && intensity > 0) {

        message +=

            " Der zusätzliche Sehfilter wird bei " +
            "dieser Berechnung nicht berücksichtigt.";

    }


    setResult(

        "#visionRatio",

        message,

        passed ? "good" : "bad"

    );

}


[
    visionSize,
    visionStrong,
    visionEffect,
    visionIntensity

].forEach((element) => {

    element.addEventListener(
        "input",
        updateVision
    );

});


/* ----------------------------------------------------------
   Augenlabor zurücksetzen
---------------------------------------------------------- */

function resetVision() {

    visionSize.value = 12;

    visionStrong.checked = false;

    visionEffect.value = "none";

    visionIntensity.value = 50;

    updateVision();

}


/* ==========================================================
   06. STATION 02 – DER BUTTON DES GRAUENS

   Zielgrößen und Abstände können verändert werden.
   Treffer und Fehlklicks dienen der Veranschaulichung,
   nicht der medizinischen Beurteilung.
========================================================== */

const targetSize = $("#targetSize");
const targetGap = $("#targetGap");

const motorBoard = $("#motorBoard");
const motorTargets = $("#motorTargets");

let hits = 0;
let misses = 0;


function updateMotor() {

    const size = Number(targetSize.value);
    const gap = Number(targetGap.value);

    motorTargets.style.setProperty(

        "--target-size",

        `${size}px`

    );

    motorTargets.style.setProperty(

        "--target-gap",

        `${gap}px`

    );

    setText("#targetSizeOut", size);
    setText("#targetGapOut", gap);

}


function updateMotorCounters() {

    setText("#hits", hits);

    setText("#misses", misses);

}


/* ----------------------------------------------------------
   Position der Ziele verändern
---------------------------------------------------------- */

function shuffleTargets() {

    const buttons = Array.from(
        motorTargets.querySelectorAll("button")
    );

    for (let i = buttons.length - 1; i > 0; i--) {

        const j = Math.floor(
            Math.random() * (i + 1)
        );

        [buttons[i], buttons[j]] =

            [buttons[j], buttons[i]];

    }

    buttons.forEach((button) => {

        motorTargets.appendChild(button);

    });

}


/* ----------------------------------------------------------
   Treffer und Fehlklicks auswerten
---------------------------------------------------------- */

motorBoard.addEventListener("click", (event) => {

    const button = event.target.closest("[data-hit]");

    if (button && button.dataset.hit === "source") {

        hits++;

        setResult(

            "#motorResult",

            "Treffer! Die Quelle wurde gefunden. " +
            "Der Pinguin ist vorsichtig optimistisch.",

            "good"

        );

    } else {

        misses++;

        setResult(

            "#motorResult",

            "Daneben. Vielleicht liegt es nicht an dir, " +
            "sondern an der Größe der Bedienfläche.",

            "bad"

        );

    }

    updateMotorCounters();

});


targetSize.addEventListener("input", updateMotor);

targetGap.addEventListener("input", updateMotor);


/* ----------------------------------------------------------
   Verbesserte Bedienflächen
---------------------------------------------------------- */

$("#motorImprove").addEventListener("click", () => {

    targetSize.value = 44;

    targetGap.value = 16;

    updateMotor();

    setResult(

        "#motorResult",

        "44 × 44 CSS-Pixel und mehr Abstand. " +
        "Wiederhole die Aufgabe und vergleiche " +
        "deinen persönlichen Eindruck.",

        "good"

    );

});


/* ----------------------------------------------------------
   Neue Vergleichsrunde
---------------------------------------------------------- */

$("#motorRound").addEventListener("click", () => {

    hits = 0;

    misses = 0;

    shuffleTargets();

    updateMotorCounters();

    setResult(

        "#motorResult",

        "Neue Runde. Die eingestellten Zielgrößen " +
        "und Abstände bleiben erhalten."

    );

});


function resetMotor() {

    hits = 0;
    misses = 0;

    targetSize.value = 16;
    targetGap.value = 3;

    updateMotor();

    updateMotorCounters();

    setResult("#motorResult", "");

}


/* ==========================================================
   07. STATION 03 – AUFMERKSAMKEIT

   Ein absichtlich schlecht gestaltetes Terminformular.
   Der Reparaturmodus verbessert die Fehlermeldung
   und erhält die Eingaben bei einer Unterbrechung.
========================================================== */

const booking = $("#booking");

const bookingDate = $("#date");
const bookingTime = $("#time");

const repairMode = $("#repair");
const popup = $("#popup");

const interruptButton = $("#interrupt");
const closePopupButton = $("#close");

let bookingFocus = null;


/* ----------------------------------------------------------
   Reparaturmodus
---------------------------------------------------------- */

function updateBookingMode() {

    booking.classList.toggle(

        "repaired",

        repairMode.checked

    );

    if (repairMode.checked) {

        bookingDate.placeholder = "TT.MM.JJJJ";

        interruptButton.textContent =

            "Unterbrechung testen";

    } else {

        bookingDate.placeholder = "";

        interruptButton.textContent =

            "Unterbrechung auslösen";

    }

    setResult("#err", "");

    bookingDate.removeAttribute("aria-invalid");

    bookingTime.removeAttribute("aria-invalid");

}


repairMode.addEventListener(

    "change",

    updateBookingMode

);


/* ----------------------------------------------------------
   Datum überprüfen
---------------------------------------------------------- */

function isValidGermanDate(value) {

    const match = value.match(

        /^(\d{2})\.(\d{2})\.(\d{4})$/

    );

    if (!match) {
        return false;
    }

    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);

    if (year < 1000) {
        return false;
    }

    const date = new Date(

        year,

        month - 1,

        day

    );

    return (

        date.getFullYear() === year &&

        date.getMonth() === month - 1 &&

        date.getDate() === day

    );

}


/* ----------------------------------------------------------
   Terminformular absenden
---------------------------------------------------------- */

booking.addEventListener("submit", (event) => {

    event.preventDefault();

    const date = bookingDate.value.trim();

    const time = bookingTime.value;

    bookingDate.removeAttribute("aria-invalid");

    bookingTime.removeAttribute("aria-invalid");


    /* Ungültiges Datumsformat */

    if (!isValidGermanDate(date)) {

        bookingDate.setAttribute(
            "aria-invalid",
            "true"
        );

        if (repairMode.checked) {

            setResult(

                "#err",

                "Bitte gib das Datum mit Tag, Monat " +
                "und Jahr ein, zum Beispiel 03.12.2026.",

                "bad"

            );

            bookingDate.focus();

        } else {

            setResult(

                "#err",

                "Fehler 03: Eingabe ungültig.",

                "bad"

            );

        }

        return;

    }


    /* Falsches Datum für die gestellte Aufgabe */

    if (date !== "03.12.2026") {

        bookingDate.setAttribute(
            "aria-invalid",
            "true"
        );

        setResult(

            "#err",

            repairMode.checked

                ? "Für diese Aufgabe wird der " +
                  "03.12.2026 benötigt."

                : "Fehler 04: Datum.",

            "bad"

        );

        if (repairMode.checked) {

            bookingDate.focus();

        }

        return;

    }


    /* Uhrzeit überprüfen */

    if (time !== "14:40") {

        bookingTime.setAttribute(
            "aria-invalid",
            "true"
        );

        setResult(

            "#err",

            repairMode.checked

                ? "Bitte wähle für diese Aufgabe " +
                  "die Uhrzeit 14:40 Uhr aus."

                : "Fehler 05: Auswahl ungültig.",

            "bad"

        );

        if (repairMode.checked) {

            bookingTime.focus();

        }

        return;

    }


    /* Erfolgreiche Buchung */

    setResult(

        "#err",

        "Geschafft! Dein fiktiver Termin am " +
        "03.12.2026 um 14:40 Uhr wurde bestätigt. " +
        "Es wurden keine Daten übermittelt.",

        "success"

    );

    setText(

        "#penguinComment",

        "Ein erfolgreich gebuchter Termin. " +
        "Ganz ohne Informatikstudium. So soll es sein."

    );

});


/* ----------------------------------------------------------
   Unterbrechung auslösen
---------------------------------------------------------- */

interruptButton.addEventListener("click", () => {

    bookingFocus = document.activeElement;

    if (repairMode.checked) {

        setResult(

            "#err",

            "Die unnötige Unterbrechung wurde verhindert. " +
            "Deine Eingaben bleiben erhalten. " +
            "Du kannst direkt weitermachen.",

            "success"

        );

        return;

    }

    popup.hidden = false;

    closePopupButton.focus();

});


/* ----------------------------------------------------------
   Unterbrechung beenden
---------------------------------------------------------- */

function closeBookingPopup() {

    popup.hidden = true;

    if (!repairMode.checked) {

        /* Absichtlich schlechter Umgang mit Eingaben */

        bookingTime.value = "";

        setResult(

            "#err",

            "Sitzung aktualisiert."

        );

    }

    if (bookingFocus) {

        bookingFocus.focus();

    } else {

        interruptButton.focus();

    }

}


closePopupButton.addEventListener(

    "click",

    closeBookingPopup

);


popup.addEventListener("keydown", (event) => {

    if (event.key === "Escape") {

        closeBookingPopup();

    }

});


function resetBooking() {

    bookingDate.value = "03/12/2026";

    bookingTime.value = "";

    repairMode.checked = false;

    popup.hidden = true;

    bookingFocus = null;

    updateBookingMode();

}


/* ==========================================================
   08. STATION 04 – HÖREN

   Browserbasierte Sprachausgabe und synthetisches Rauschen.

   WICHTIG:
   Das Experiment stellt erschwerte Sprachverständlichkeit
   dar. Es simuliert keine konkrete Hörschädigung.
========================================================== */

const announcements = {

    bus: {

        text:

            "Der Bus fährt um vierzehn Uhr vierzig " +
            "an Haltestelle drei ab.",

        transcript:

            "Der Bus fährt um 14:40 Uhr " +
            "an Haltestelle drei ab.",

        answers: [

            "14:14 Uhr",
            "14:40 Uhr",
            "15:40 Uhr"

        ],

        correct: 1

    },

    train: {

        text:

            "Der Regionalzug fährt heute " +
            "von Gleis sieben ab.",

        transcript:

            "Der Regionalzug fährt heute " +
            "von Gleis 7 ab.",

        answers: [

            "Gleis 4",
            "Gleis 7",
            "Gleis 10"

        ],

        correct: 1

    },

    room: {

        text:

            "Ihr Termin findet im Raum " +
            "zweihundertdrei statt.",

        transcript:

            "Ihr Termin findet im Raum 203 statt.",

        answers: [

            "Raum 230",
            "Raum 213",
            "Raum 203"

        ],

        correct: 2

    }

};


const announcementSelect = $("#announcement");

const noiseLevel = $("#noiseLevel");

let audioContext = null;
let noiseSource = null;
let noiseGain = null;

let currentUtterance = null;

let audioRun = 0;
let audioTimeout = null;


/* ----------------------------------------------------------
   Synthetisches Hintergrundrauschen erzeugen

   Die Lautstärke wird bewusst begrenzt.
---------------------------------------------------------- */

async function startNoise(level) {

    if (level <= 0) {
        return;
    }

    const AudioContextClass =

        window.AudioContext ||

        window.webkitAudioContext;

    if (!AudioContextClass) {

        throw new Error(
            "Web Audio wird nicht unterstützt."
        );

    }

    if (!audioContext) {

        audioContext = new AudioContextClass();

    }

    if (audioContext.state === "suspended") {

        await audioContext.resume();

    }

    const sampleRate = audioContext.sampleRate;

    const bufferSize = sampleRate * 2;

    const noiseBuffer = audioContext.createBuffer(

        1,

        bufferSize,

        sampleRate

    );

    const data = noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {

        data[i] = Math.random() * 2 - 1;

    }


    /* Rauschquelle */

    noiseSource = audioContext.createBufferSource();

    noiseSource.buffer = noiseBuffer;

    noiseSource.loop = true;


    /* Filter für ein weicheres Rauschen */

    const filter = audioContext.createBiquadFilter();

    filter.type = "lowpass";

    filter.frequency.value = 1600;


    /* Begrenzte Lautstärke */

    noiseGain = audioContext.createGain();

    noiseGain.gain.value =

        (level / 100) * 0.12;


    noiseSource.connect(filter);

    filter.connect(noiseGain);

    noiseGain.connect(audioContext.destination);

    noiseSource.start();

}


/* ----------------------------------------------------------
   Rauschen beenden
---------------------------------------------------------- */

function stopNoise() {

    if (noiseSource) {

        try {

            noiseSource.stop();

            noiseSource.disconnect();

        } catch (error) {

            // Die Quelle wurde bereits beendet.

        }

        noiseSource = null;

    }

    if (noiseGain) {

        noiseGain.disconnect();

        noiseGain = null;

    }

}


/* ----------------------------------------------------------
   Gesamte Audioausgabe beenden
---------------------------------------------------------- */

function stopAudio(showMessage = true) {

    audioRun++;

    clearTimeout(audioTimeout);

    audioTimeout = null;

    if ("speechSynthesis" in window) {

        window.speechSynthesis.cancel();

    }

    currentUtterance = null;

    stopNoise();

    if (showMessage) {

        setText(

            "#audioStatus",

            "Wiedergabe beendet."

        );

    }

}


/* ----------------------------------------------------------
   Ansage und Antwortmöglichkeiten vorbereiten
---------------------------------------------------------- */

function updateAnnouncement() {

    stopAudio(false);

    const announcement =

        announcements[announcementSelect.value];

    setText(

        "#transcript",

        announcement.transcript

    );

    setText("#audioStatus", "");

    setText("#audioFeedback", "");

    const answersContainer = $("#audioAnswers");

    answersContainer.replaceChildren();


    announcement.answers.forEach((answer, index) => {

        const button = document.createElement("button");

        button.type = "button";

        button.textContent = answer;

        button.setAttribute("aria-pressed", "false");


        button.addEventListener("click", () => {

            answersContainer

                .querySelectorAll("button")

                .forEach((item) => {

                    item.setAttribute(

                        "aria-pressed",

                        "false"

                    );

                });

            button.setAttribute(

                "aria-pressed",

                "true"

            );

            if (index === announcement.correct) {

                setResult(

                    "#audioFeedback",

                    "Richtig verstanden! " +
                    "Wiederhole die Ansage mit " +
                    "einer anderen Rauschstärke.",

                    "good"

                );

            } else {

                setResult(

                    "#audioFeedback",

                    "Nicht ganz. Die richtige Antwort ist: " +

                    announcement.answers[
                        announcement.correct
                    ] +

                    ". Eine Textalternative kann " +
                    "solche Unsicherheiten reduzieren.",

                    "bad"

                );

            }

        });

        answersContainer.appendChild(button);

    });

}


/* ----------------------------------------------------------
   Ansage abspielen
---------------------------------------------------------- */

$("#speak").addEventListener("click", async () => {

    stopAudio(false);

    const run = audioRun;

    if (!("speechSynthesis" in window)) {

        setText(

            "#audioStatus",

            "Dieser Browser unterstützt keine " +
            "Sprachausgabe. Nutze die Textfassung."

        );

        return;

    }

    const announcement =

        announcements[announcementSelect.value];

    const level = Number(noiseLevel.value);

    let noiseWarning = "";

    setText("#audioFeedback", "");


    try {

        await startNoise(level);

    } catch (error) {

        stopNoise();

        noiseWarning =

            " Hintergrundrauschen ist in diesem " +
            "Browser nicht verfügbar.";

    }


    /* Verhindert verspäteten Start nach Stationswechsel */

    if (run !== audioRun) {

        stopNoise();

        return;

    }


    const utterance =

        new SpeechSynthesisUtterance(

            announcement.text

        );

    currentUtterance = utterance;

    utterance.lang = "de-DE";

    utterance.rate = 0.95;

    utterance.pitch = 1;

    utterance.volume = 0.8;


    /* Deutsche Stimme auswählen, sofern verfügbar */

    const voices = window.speechSynthesis.getVoices();

    const germanVoice = voices.find(

        (voice) => voice.lang === "de-DE"

    ) || voices.find(

        (voice) => voice.lang.startsWith("de")

    );

    if (germanVoice) {

        utterance.voice = germanVoice;

    }


    utterance.onstart = () => {

        if (run !== audioRun) {
            return;
        }

        setText(

            "#audioStatus",

            "Ansage wird abgespielt." + noiseWarning

        );

    };


    utterance.onend = () => {

        if (run !== audioRun) {
            return;
        }

        clearTimeout(audioTimeout);

        stopNoise();

        currentUtterance = null;

        setText(

            "#audioStatus",

            "Ansage beendet. Was hast du verstanden?"

        );

    };


    utterance.onerror = () => {

        if (run !== audioRun) {
            return;
        }

        clearTimeout(audioTimeout);

        stopNoise();

        currentUtterance = null;

        setText(

            "#audioStatus",

            "Die Sprachausgabe konnte nicht " +
            "abgeschlossen werden. " +
            "Nutze alternativ die Textfassung."

        );

    };


    /* Sicherheitsabschaltung bei Browserproblemen */

    audioTimeout = setTimeout(() => {

        if (run === audioRun) {

            stopAudio(false);

            setText(

                "#audioStatus",

                "Wiedergabe automatisch beendet."

            );

        }

    }, 20000);


    window.speechSynthesis.speak(utterance);

});


$("#stop").addEventListener("click", () => {

    stopAudio();

});


announcementSelect.addEventListener(

    "change",

    updateAnnouncement

);


noiseLevel.addEventListener("input", () => {

    const level = Number(noiseLevel.value);

    setText("#noiseOut", level);

    if (noiseGain && audioContext) {

        noiseGain.gain.setTargetAtTime(

            (level / 100) * 0.12,

            audioContext.currentTime,

            0.05

        );

    }

});


function resetHearing() {

    stopAudio(false);

    announcementSelect.value = "bus";

    noiseLevel.value = 0;

    setText("#noiseOut", "0");

    updateAnnouncement();

}


/* Audio beim Verlassen der Seite beenden */

window.addEventListener("pagehide", () => {

    stopAudio(false);

});


document.addEventListener(

    "visibilitychange",

    () => {

        if (document.hidden) {

            stopAudio(false);

        }

    }

);


/* ==========================================================
   09. STATION 05 – NACHRICHTENVERGLEICH

   Zwei Darstellungen derselben fiktiven Nachricht.
   Die Originalquelle ist lokal eingebunden.
========================================================== */

const originalSource = $("#original");

let lastSourceButton = null;


$$("[data-source]").forEach((button) => {

    button.addEventListener("click", () => {

        lastSourceButton = button;

        originalSource.hidden = false;

        const article = button.closest("article");

        const result = article.querySelector(".result");

        result.textContent =

            "Originalquelle geöffnet.";

        originalSource.focus({

            preventScroll: true

        });

        scrollToElement(originalSource);

    });

});


$("#returnSource").addEventListener("click", () => {

    originalSource.hidden = true;

    if (lastSourceButton) {

        lastSourceButton.focus();

    }

});


$$("[data-share]").forEach((button) => {

    button.addEventListener("click", () => {

        const article = button.closest("article");

        const result = article.querySelector(".result");

        result.textContent =

            "Weitergabe simuliert. " +
            "Es wurde nichts veröffentlicht. " +
            "Hast du vorher die Quelle geprüft?";

        setText(

            "#penguinComment",

            "Teilen ging erstaunlich schnell. " +
            "Die Quelle zu finden war offenbar " +
            "nicht ganz so wichtig."

        );

    });

});


function resetNews() {

    originalSource.hidden = true;

    lastSourceButton = null;

    $$(".news .result").forEach((element) => {

        element.textContent = "";

    });

}


/* ==========================================================
   10. STATION 06 – KONTRAST-TÜV

   Tatsächliche Berechnung der Kontrastverhältnisse.
   Keine vorgegebenen oder gerundeten Prüfentscheidungen.
========================================================== */

const foregroundInput = $("#fg");

const backgroundInput = $("#bg");

const contrastSample = $("#sample");


function updateContrast() {

    const foreground = foregroundInput.value;

    const background = backgroundInput.value;

    const ratio = calculateContrast(

        foreground,

        background

    );


    /* Live-Vorschau */

    contrastSample.style.color = foreground;

    contrastSample.style.backgroundColor = background;


    /* WCAG-Prüfung */

    let message =

        `Kontrastverhältnis: ${formatNumber(ratio)} : 1. `;


    if (ratio >= 7) {

        message +=

            "AA und AAA für normalen Text erreicht. " +
            "Der Pinguin genehmigt diese Farbkombination.";

    } else if (ratio >= 4.5) {

        message +=

            "AA für normalen Text erreicht. " +
            "AAA für normalen Text noch nicht erreicht.";

    } else if (ratio >= 3) {

        message +=

            "AA für großen Text erreicht. " +
            "Für normalen Text reicht der Kontrast nicht aus.";

    } else {

        message +=

            "Der Mindestkontrast für normalen und " +
            "großen Text wird nicht erreicht. " +
            "Schönes Grau allein genügt leider nicht.";

    }


    setResult(

        "#ratio",

        message,

        ratio >= 4.5 ? "good" : "bad"

    );

}


foregroundInput.addEventListener(

    "input",

    updateContrast

);


backgroundInput.addEventListener(

    "input",

    updateContrast

);


/* Vorgegebene Vergleichsfarben */

$$("[data-color]").forEach((button) => {

    button.addEventListener("click", () => {

        foregroundInput.value = button.dataset.color;

        updateContrast();

    });

});


function resetContrast() {

    foregroundInput.value = "#a9b0b8";

    backgroundInput.value = "#f3f6f8";

    updateContrast();

}


/* ==========================================================
   11. STATION 07 – FAKE NEWS

   Weitergabe und Überzeugung sind nicht dasselbe.
========================================================== */

$$("[data-answer]").forEach((button) => {

    button.addEventListener("click", () => {

        const answer = Number(button.dataset.answer);

        $$("[data-answer]").forEach((item) => {

            item.setAttribute(

                "aria-pressed",

                String(item === button)

            );

        });


        if (answer === 2) {

            setResult(

                "#answer",

                "Richtig! Die Plattform registriert zwei " +
                "Weitergaben. Die Motivation dahinter " +
                "ist jedoch unterschiedlich. Person A " +
                "stimmt zu, Person B möchte die Nachricht " +
                "überprüfen. Aus der Anzahl der Weitergaben " +
                "lässt sich keine sichere Aussage über " +
                "die Überzeugungen der Personen ableiten.",

                "good"

            );

        } else {

            setResult(

                "#answer",

                "Nicht ganz. Beide Personen haben den " +
                "Link weitergegeben. Die Plattform " +
                "registriert deshalb zwei Weitergaben, " +
                "unabhängig von ihrer jeweiligen Motivation.",

                "bad"

            );

        }

    });

});


function resetFakeNews() {

    setResult("#answer", "");

    $$("[data-answer]").forEach((button) => {

        button.setAttribute(

            "aria-pressed",

            "false"

        );

    });

}


/* ==========================================================
   12. STATION 08 – SOFTWARE-WERKSTATT

   Das zentrale Reparaturexperiment.

   Sechs Maßnahmen können unabhängig voneinander
   aktiviert und wieder deaktiviert werden.
========================================================== */

const repairArticle = $("#repairArticle");

const repairCheckboxes = $$("[data-fix]");

const repairProgress = $("#repairProgress");

const repairSource = $("#repairSource");

const repairShare = $("#repairShare");


const repairMessages = [

    "Die Oberfläche hat offensichtlich schon " +
    "bessere Tage gesehen. Vielleicht auch nicht.",

    "Die erste Reparatur ist erledigt. " +
    "Ein kleiner Schritt für den Entwickler.",

    "Zwei Verbesserungen. Langsam erkennt man, " +
    "dass die Seite für Menschen gedacht ist.",

    "Halbzeit! Die Software entwickelt " +
    "erste Anzeichen von Benutzerfreundlichkeit.",

    "Vier Reparaturen. Der ursprüngliche Entwickler " +
    "darf langsam aus dem Urlaub zurückkommen.",

    "Fast geschafft. Eine letzte Baustelle " +
    "ist noch übrig.",

    "Alle sechs Maßnahmen umgesetzt! " +
    "Die Oberfläche ist deutlich verbessert. " +
    "Jetzt fehlen noch technische Prüfungen " +
    "und Tests mit tatsächlichen Nutzenden."

];


/* ----------------------------------------------------------
   Reparaturen anwenden
---------------------------------------------------------- */

function updateWorkshop() {

    const activeFixes = new Set(

        repairCheckboxes

            .filter((checkbox) => checkbox.checked)

            .map((checkbox) => checkbox.dataset.fix)

    );


    /* CSS-Klassen setzen */

    repairCheckboxes.forEach((checkbox) => {

        repairArticle.classList.toggle(

            `fix-${checkbox.dataset.fix}`,

            checkbox.checked

        );

    });


    /* Reparatur 03: Metadaten verständlich beschriften */

    if (activeFixes.has("source")) {

        setText(

            "#repairMeta",

            "Quelle: Stadtinfo (fiktiv)\n" +

            "Veröffentlicht am: 12.10.2026"

        );

    } else {

        setText(

            "#repairMeta",

            "stadtinfo / 121026"

        );

    }


    /* Reparatur 04: Eindeutige Bedienflächen */

    repairSource.textContent =

        activeFixes.has("buttons")

            ? "Quelle prüfen"

            : "↗";


    /* Reparatur 05: Sinnvolle Priorisierung */

    repairShare.textContent =

        activeFixes.has("priority")

            ? "Teilen"

            : "JETZT TEILEN!";


    /* Fortschritt */

    const completed = activeFixes.size;

    repairProgress.value = completed;

    setText(

        "#repairCount",

        `${completed} von 6 Maßnahmen`

    );


    /* Tatsächlicher Kontrast der Metadaten */

    const foreground = activeFixes.has("contrast")

        ? "#17324d"

        : "#a9b0b8";

    const ratio = calculateContrast(

        foreground,

        "#f3f6f8"

    );

    setText(

        "#repairRatio",

        `${formatNumber(ratio)} : 1`

    );


    /* Schriftgröße der Metadaten */

    const metadataSize = parseFloat(

        getComputedStyle(
            $("#repairMeta")
        ).fontSize

    );

    setText(

        "#repairSize",

        `${metadataSize} px`

    );


    /* Rückmeldung */

    setResult(

        "#repairFeedback",

        repairMessages[completed],

        completed === 6 ? "good" : ""

    );


    /* Professor Pinguin reagiert */

    setText(

        "#penguinComment",

        repairMessages[completed]

    );

}


repairCheckboxes.forEach((checkbox) => {

    checkbox.addEventListener(

        "change",

        updateWorkshop

    );

});


/* ----------------------------------------------------------
   Funktionen der reparierbaren Nachrichtenseite
---------------------------------------------------------- */

repairSource.addEventListener("click", () => {

    setText(

        "#repairNotice",

        "Originalquelle: Stadtinfo (fiktiv), " +
        "12.10.2026. Die Bibliothek plant längere " +
        "Öffnungszeiten an zwei Abenden. " +
        "Diese Meldung wurde für das Experiment erfunden."

    );

});


repairShare.addEventListener("click", () => {

    setText(

        "#repairNotice",

        "Weitergabe simuliert. " +
        "Es wurde keine Nachricht veröffentlicht."

    );

});


function resetWorkshop() {

    repairCheckboxes.forEach((checkbox) => {

        checkbox.checked = false;

    });

    setText("#repairNotice", "");

    updateWorkshop();

}


/* ==========================================================
   13. STATION 09 – DER ENTWICKLER-TÜV

   Fachliche Wiederholung der Ausstellungsinhalte.
   Kein wissenschaftlich validiertes Testverfahren.
========================================================== */

const quiz = [

    {

        question:

            "Eine Person kann einen hellgrauen " +
            "Hinweis kaum erkennen. Was sollte " +
            "zuerst überprüft werden?",

        answers: [

            "Ob die Person alt genug für die Software ist.",

            "Der Kontrast zwischen Text und Hintergrund.",

            "Ob ein neuer Computer gekauft werden muss."

        ],

        correct: 1,

        explanation:

            "Der Textkontrast ist eine überprüfbare " +
            "Eigenschaft der Oberfläche. WCAG 1.4.3 " +
            "fordert für normalen Text grundsätzlich " +
            "ein Kontrastverhältnis von mindestens 4,5 : 1."

    },

    {

        question:

            "Welcher Mindestkontrast gilt nach WCAG " +
            "1.4.3 grundsätzlich für normalen Text?",

        answers: [

            "2 : 1",

            "3 : 1",

            "4,5 : 1"

        ],

        correct: 2,

        explanation:

            "Normaler Text benötigt grundsätzlich " +
            "4,5 : 1 auf Stufe AA. Für großen Text " +
            "gelten 3 : 1. Das Kriterium enthält Ausnahmen."

    },

    {

        question:

            "Welche Zielgröße nennt WCAG 2.2 " +
            "unter 2.5.8 grundsätzlich auf Stufe AA?",

        answers: [

            "24 × 24 CSS-Pixel",

            "12 × 12 CSS-Pixel",

            "44 × 44 CSS-Pixel"

        ],

        correct: 0,

        explanation:

            "WCAG 2.5.8 nennt grundsätzlich " +
            "24 × 24 CSS-Pixel und enthält unter " +
            "anderem Ausnahmen für ausreichende Abstände. " +
            "44 × 44 CSS-Pixel gehören zu Kriterium " +
            "2.5.5 auf Stufe AAA."

    },

    {

        question:

            "Eine Terminbuchung schlägt fehl. " +
            "Welche Rückmeldung ist am hilfreichsten?",

        answers: [

            "Fehler 03.",

            "Ein roter Rahmen ohne weiteren Hinweis.",

            "Bitte gib das Datum im Format " +
            "TT.MM.JJJJ ein, zum Beispiel 03.12.2026."

        ],

        correct: 2,

        explanation:

            "Eine verständliche Fehlermeldung erklärt " +
            "das Problem und zeigt eine Möglichkeit " +
            "zur Korrektur. Farbe allein reicht nicht aus."

    },

    {

        question:

            "Eine Durchsage ist bei Hintergrundgeräuschen " +
            "schwer verständlich. Welche Ergänzung hilft?",

        answers: [

            "Eine gut zugängliche Textfassung.",

            "Zusätzliche Hintergrundmusik.",

            "Die Durchsage nur einmal abspielen."

        ],

        correct: 0,

        explanation:

            "Eine Textfassung bietet einen alternativen " +
            "Informationszugang. Nutzende sind dadurch " +
            "nicht ausschließlich auf ihr Hörvermögen " +
            "angewiesen."

    },

    {

        question:

            "Zwei Personen teilen dieselbe Nachricht. " +
            "Was lässt sich daraus sicher ableiten?",

        answers: [

            "Beide halten die Nachricht für wahr.",

            "Beide haben die Nachricht weitergegeben.",

            "Beide haben die Nachricht vollständig gelesen."

        ],

        correct: 1,

        explanation:

            "Eine Weitergabe allein verrät nicht " +
            "zuverlässig die Motivation oder Überzeugung " +
            "einer Person. Teilen und Glauben sind " +
            "unterschiedliche Verhaltensweisen."

    },

    {

        question:

            "Ein Entwickler trägt einen " +
            "Alterssimulationsanzug. Was kann er " +
            "daraus ableiten?",

        answers: [

            "Er weiß jetzt genau, wie alle älteren " +
            "Menschen ihre Umwelt wahrnehmen.",

            "Weitere Nutzertests sind nicht mehr nötig.",

            "Er kann ausgewählte Nutzungshürden " +
            "erleben und Gestaltungsfragen ableiten."

        ],

        correct: 2,

        explanation:

            "Alterssimulationen können ausgewählte " +
            "Einschränkungen veranschaulichen. Sie bilden " +
            "individuelle Erfahrungen, Anpassungsstrategien " +
            "und tatsächliches Altern jedoch nicht " +
            "vollständig ab."

    },

    {

        question:

            "Eine Webseite besteht den Kontrasttest. " +
            "Ist sie damit vollständig barrierefrei?",

        answers: [

            "Ja. Der Kontrastrechner hat gesprochen.",

            "Nein. Weitere technische Prüfungen und " +
            "die Beteiligung tatsächlicher Nutzender " +
            "sind notwendig.",

            "Ja, sofern die Webseite modern aussieht."

        ],

        correct: 1,

        explanation:

            "Barrierefreiheit umfasst weit mehr als " +
            "Textkontraste. Dazu gehören beispielsweise " +
            "Tastaturbedienung, verständliche Inhalte, " +
            "Vergrößerbarkeit und technische Robustheit."

    }

];


/* ----------------------------------------------------------
   Quiz dynamisch erzeugen
---------------------------------------------------------- */

function buildQuiz() {

    const container = $("#quizQuestions");

    container.replaceChildren();


    quiz.forEach((item, questionIndex) => {

        const fieldset = document.createElement("fieldset");

        const legend = document.createElement("legend");

        legend.textContent =

            `${questionIndex + 1}. ${item.question}`;

        fieldset.appendChild(legend);


        item.answers.forEach((answer, answerIndex) => {

            const label = document.createElement("label");

            const input = document.createElement("input");

            input.type = "radio";

            input.name = `quiz-${questionIndex}`;

            input.value = answerIndex;

            label.appendChild(input);

            label.appendChild(

                document.createTextNode(answer)

            );

            fieldset.appendChild(label);

        });

        container.appendChild(fieldset);

    });

}


/* ----------------------------------------------------------
   Quiz auswerten
---------------------------------------------------------- */

$("#quizSubmit").addEventListener("click", () => {

    let score = 0;

    let answered = 0;

    let firstUnanswered = null;

    const explanationContainer = $("#quizExplanation");

    explanationContainer.replaceChildren();


    /* Zunächst prüfen, ob alle Fragen beantwortet wurden */

    quiz.forEach((item, index) => {

        const selected = $(

            `input[name="quiz-${index}"]:checked`

        );

        if (selected) {

            answered++;

        } else if (!firstUnanswered) {

            firstUnanswered = $(

                `input[name="quiz-${index}"]`

            );

        }

    });


    if (answered < quiz.length) {

        setResult(

            "#quizResult",

            `Du hast ${answered} von ${quiz.length} ` +

            "Fragen beantwortet. Es gibt keinen Zeitdruck. " +

            "Der Pinguin wartet.",

            "bad"

        );

        if (firstUnanswered) {

            firstUnanswered.focus();

        }

        return;

    }


    /* Antworten auswerten */

    quiz.forEach((item, index) => {

        const selected = $(

            `input[name="quiz-${index}"]:checked`

        );

        const correct =

            Number(selected.value) === item.correct;

        if (correct) {

            score++;

        }


        /* Individuelle fachliche Rückmeldung */

        const explanation = document.createElement("article");

        explanation.classList.add(

            correct ? "correct" : "incorrect"

        );


        const heading = document.createElement("h3");

        heading.textContent =

            `Frage ${index + 1}: ` +

            (correct ? "Richtig" : "Noch nicht ganz");


        const correctAnswer = document.createElement("p");

        correctAnswer.textContent =

            "Richtige Antwort: " +

            item.answers[item.correct];


        const explanationText = document.createElement("p");

        explanationText.textContent = item.explanation;


        explanation.append(

            heading,

            correctAnswer,

            explanationText

        );

        explanationContainer.appendChild(explanation);

    });


    /* Gesamtergebnis */

    let message =

        `${score} von ${quiz.length} Antworten richtig. `;


    if (score === quiz.length) {

        message +=

            "Entwickler-TÜV bestanden! " +

            "Professor Pinguin ist begeistert. " +

            "Das ist allerdings noch kein " +

            "Barrierefreiheitszertifikat.";

    } else if (score >= 6) {

        message +=

            "Sehr ordentlich. Einige kleinere " +

            "Baustellen sind noch vorhanden.";

    } else if (score >= 4) {

        message +=

            "Die Grundlagen sind vorhanden. " +

            "Ein weiterer Besuch in der Werkstatt " +

            "könnte sich lohnen.";

    } else {

        message +=

            "Die Software bleibt vorerst in der Werkstatt. " +

            "Du darfst selbstverständlich noch einmal ran.";

    }


    setResult(

        "#quizResult",

        message,

        score === quiz.length ? "good" : ""

    );


    setText(

        "#penguinComment",

        score === quiz.length

            ? "Alle Fragen richtig. Ich bin stolz. " +
              "Und das kommt bei Pinguinen selten vor."

            : "Fehler sind zum Lernen da. " +
              "Schlechte Oberflächen zum Überarbeiten."

    );

});


function resetQuiz() {

    buildQuiz();

    setResult("#quizResult", "");

    $("#quizExplanation").replaceChildren();

}


/* ==========================================================
   14. STATIONEN ZURÜCKSETZEN

   Es wird nur die aktuelle Station zurückgesetzt.
   Andere Experimente behalten ihren Zustand.
========================================================== */

const resetFunctions = [

    resetVision,

    resetMotor,

    resetBooking,

    resetHearing,

    resetNews,

    resetContrast,

    resetFakeNews,

    resetWorkshop,

    resetQuiz

];


$("#reset").addEventListener("click", () => {

    stopAudio(false);

    const resetFunction =

        resetFunctions[currentStation];

    if (resetFunction) {

        resetFunction();

    }


    /* Wissenschaftliche Erklärungen schließen */

    stations[currentStation]

        .querySelectorAll("details")

        .forEach((details) => {

            details.open = false;

        });


    setText(

        "#penguinComment",

        penguinComments[currentStation]

    );

});


/* ==========================================================
   15. INITIALISIERUNG

   Alle Experimente werden vorbereitet.
   Beim ersten Seitenaufruf bleibt die Ausstellung sichtbar.
========================================================== */

function initializeLaboratory() {

    resetVision();

    resetMotor();

    resetBooking();

    resetHearing();

    resetNews();

    resetContrast();

    resetFakeNews();

    resetWorkshop();

    resetQuiz();


    /* Startzustand */

    exhibition.hidden = false;

    laboratory.hidden = true;

    stations.forEach((station) => {

        station.hidden = true;

    });


    /* Kleine Begrüßung für Entwickler */

    console.info(

        "%cW.LABOR – Wahrnehmungslabor 2.0",

        "color: #087e82; " +

        "font-size: 22px; " +

        "font-weight: bold;"

    );

    console.info(

        "Systemdiagnose: Der Mensch ist kein Bug."

    );

    console.info(

        "Professor Pinguin hat das Labor geöffnet."

    );

}


initializeLaboratory();


/* ==========================================================

   ENDE DER JAVASCRIPT-DATEI

   SYSTEMDIAGNOSE

   Mensch:              OK
   Software:            Überarbeitet
   Experimentierlabor:  Initialisiert
   Pinguin:             Einsatzbereit

   Hinweis:
   Eine funktionierende Oberfläche ist noch kein
   Nachweis vollständiger Barrierefreiheit.

   Der Mensch ist kein Bug.

========================================================== */
