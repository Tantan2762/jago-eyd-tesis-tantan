

const data = [
    {
        type: "aha",
        content: {
            source: {
                html: `<div style="font-size:20px;text-align:center;">
        <p>Abjad yang dipakai dalam ejaan bahasa Indonesia terdiri atas 26 huruf berikut.</p>
        <p> Huruf Kapital:</p>
        <p>A B C D E F G H I J K L M <br/>
        N O P Q R S T U V W X Y Z</p>
        <p> Huruf Nonkapital:</p>
        <p>a b c d e f g h i j k l m <br/>
        n o p q r s t u v w x y z</p>
        </div>` },
            button_label: "Saya Siap!",
            poin: 10
        }

    },
    {
        type: "quiz",
        content: {
            question: "Mana yang tidak termasuk ke dalam huruf dalam ejaan bahasa Indonesia?",
            answers: ["A", "B", "C", "Ɔ"],
            correct: "Ɔ",
            poin: 10
        }
    },
    {
        type: "aha",
        content: {
            source: {
                html: `<div style="font-size:20px;text-align:center;">
        <p>Nama dan cara pengucapan dari 26 huruf dalam ejaan bahasa Indonesia adalah sebagai berikut.</p>
        <p> Nama Huruf:</p>
        <p>a be ce de e ef ge ha i je ka el em <br/>
        en o pe ki er es te u ve we eks ye zet</p>
        <p> Pengucapan:</p>
        <p>a bé cé dé é èf gé ha i jé ka èl èm <br/>
        èn o pé ki èr ès té u vé wé èks yé zèt</p>
        </div>` },
            button_label: "Saya Mengerti!",
            poin: 10
        }

    },
    {
        type: "susun",
        content: {
            task: "Susun pengucapan huruf untuk:",
            question: "T N I",
            options: ["te", "té", "en", "èn", "a", "i", "n", "t"],
            correct: ["té", "èn", "i"],
            poin: 10

        }
    }
]



export default data;