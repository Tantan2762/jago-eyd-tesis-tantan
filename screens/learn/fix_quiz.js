const fs = require('fs');

function fixFile(file, isTrueCode) {
  let text = fs.readFileSync(file, 'utf8');
  
  // Find the exact broken block (literal \n followed by if statement)
  const brokenRegex = /\\n\s+if \(isTest && typeof onAnswer === 'function'\) \{\s+onAnswer\(item\.id, item\.activity_id \|\| item\.module_id, isTrue\);\s+\}/;
  
  if (brokenRegex.test(text)) {
    const fixedBlock = `${isTrueCode}\n    const jawaban = isTrue ? 2 : 1;\n\n    if (isTest && typeof onAnswer === 'function') {\n      onAnswer(item.id, item.activity_id || item.module_id, isTrue);\n    }`;
    text = text.replace(brokenRegex, fixedBlock);
    fs.writeFileSync(file, text);
    console.log(file + " fixed!");
  } else {
    console.log(file + " not broken or already fixed.");
  }
}

fixFile('quiz-mc.js', 'const isTrue = selected === item.content?.correct;');
fixFile('quiz-tf-bkt.js', 'const isTrue = selected === item.content?.correct;');
fixFile('quiz-highlight-error.js', 'const isTrue = selectedTokenIndex === Number(item.content?.correct_token_index);');
fixFile('quiz-fill-blank.js', 'const isTrue = userAnswer.trim().toLowerCase() === String(item.content?.correct).trim().toLowerCase();');
fixFile('quiz-construct-tokens.js', 'const isTrue = userTokens.join(" ") === item.content?.correct_tokens.join(" ");');
fixFile('quiz-choose-best.js', 'const isTrue = selected === item.content?.correct;');
