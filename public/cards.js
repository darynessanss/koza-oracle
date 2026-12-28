/* Скани колоди Райдера-Вейта 1909 року (Pam-A). Порядок файлів cards/NN.webp:
   00-21 старші аркани, 22-35 Жезли, 36-49 Кубки, 50-63 Мечі, 64-77 Пентаклі (туз, 2-10, паж, лицар, королева, король) */
window.cardArt=i=>`<span class="art"><img src="cards/${String(i).padStart(2,'0')}.webp" alt="" loading="lazy" width="480" height="823"></span>`;
window.CARD_EN=[...'The Fool,The Magician,The High Priestess,The Empress,The Emperor,The Hierophant,The Lovers,The Chariot,Strength,The Hermit,Wheel of Fortune,Justice,The Hanged Man,Death,Temperance,The Devil,The Tower,The Star,The Moon,The Sun,Judgement,The World'.split(','),
  ...['Wands','Cups','Swords','Pentacles'].flatMap(s=>'Ace,Two,Three,Four,Five,Six,Seven,Eight,Nine,Ten,Page,Knight,Queen,King'.split(',').map(r=>r+' of '+s))];
