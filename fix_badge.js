const fs = require('fs');
const files = [
  'screens/learn/quiz-mc.js', 'screens/learn/quiz-tf-bkt.js', 'screens/learn/quiz-highlight-error.js',
  'screens/learn/quiz-fill-blank.js', 'screens/learn/quiz-construct-tokens.js', 'screens/learn/quiz-choose-best.js'
];
files.forEach(f => {
  let text = fs.readFileSync(f, 'utf8');
  // Revert back from broken state:
  text = text.replace(/\{testMode === 'Menyelam' \? \$\{index \+ 1\} : \$\{index \+ 1\}\//g, '{testMode === \'Menyelam\' ? String(index + 1) : String(index + 1) + \'/\' + length}');
  fs.writeFileSync(f, text);
  console.log(f + ' fixed.');
});
