/**
 * XML Formatter & Validator API
 * Process XML formatting, validation, minification
 */

// Simple XML parser for validation
function parseXML(xml) {
  // Check for XML declaration
  const hasDeclaration = /^\s*<\?xml/.test(xml);

  // Basic validation
  const errors = [];
  const stack = [];
  let position = 0;
  let inTag = false;
  let inString = false;
  let stringChar = '';
  let tagName = '';
  let currentTag = '';

  for (let i = 0; i < xml.length; i++) {
    const char = xml[i];
    const nextChar = xml[i + 1] || '';

    if (inString) {
      if (char === stringChar && xml[i - 1] !== '\\') {
        inString = false;
      }
      continue;
    }

    if (char === '"' || char === "'") {
      inString = true;
      stringChar = char;
      continue;
    }

    if (char === '<' && nextChar === '?') {
      // Processing instruction - skip
      let j = i + 2;
      while (j < xml.length && !(xml[j] === '?' && xml[j + 1] === '>')) {
        j++;
      }
      i = j + 1;
      continue;
    }

    if (char === '<' && nextChar === '!') {
      if (xml.substring(i, i + 4) === '<!--') {
        // Comment - skip
        let j = i + 4;
        while (j < xml.length && !(xml[j] === '-' && xml[j + 1] === '-' && xml[j + 2] === '>')) {
          j++;
        }
        i = j + 2;
        continue;
      }
      if (xml.substring(i, i + 9) === '<![CDATA[') {
        // CDATA - skip
        let j = i + 9;
        while (j < xml.length && !(xml[j] === ']' && xml[j + 1] === ']' && xml[j + 2] === '>')) {
          j++;
        }
        i = j + 2;
        continue;
      }
      if (xml.substring(i, i + 9) === '<!DOCTYPE') {
        // DOCTYPE - skip
        let j = i + 9;
        let depth = 1;
        while (j < xml.length && depth > 0) {
          if (xml[j] === '<') depth++;
          if (xml[j] === '>') depth--;
          j++;
        }
        i = j - 1;
        continue;
      }
    }

    if (char === '<' && nextChar !== '/') {
      // Opening tag
      inTag = true;
      let j = i + 1;
      tagName = '';
      while (j < xml.length && xml[j] !== '>' && xml[j] !== ' ' && xml[j] !== '/' && xml[j] !== '\n' && xml[j] !== '\t') {
        tagName += xml[j];
        j++;
      }
      currentTag = tagName;

      // Check for self-closing tag
      while (j < xml.length && xml[j] !== '>') {
        if (xml[j] === '/' && xml[j + 1] === '>') {
          inTag = false;
          break;
        }
        j++;
      }

      if (!xml.substring(i, j + 1).endswith('/>')) {
        stack.push(tagName);
      }
      continue;
    }

    if (char === '<' && nextChar === '/') {
      // Closing tag
      let j = i + 2;
      let closingTag = '';
      while (j < xml.length && xml[j] !== '>' && xml[j] !== ' ') {
        closingTag += xml[j];
        j++;
      }

      const expectedTag = stack.pop();
      if (expectedTag !== closingTag) {
        errors.push({
          message: `Mismatched tags: expected </${expectedTag || 'none'}>, found </${closingTag}>`,
          position: i,
          line: xml.substring(0, i).split('\n').length
        });
      }
      continue;
    }
  }

  if (stack.length > 0) {
    errors.push({
      message: `Unclosed tags: ${stack.join(', ')}`,
      position: xml.length - 1,
      line: xml.split('\n').length
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    hasDeclaration
  };
}

// Format XML with indentation
function formatXML(xml, indent = '  ') {
  let formatted = '';
  let depth = 0;
  let inTag = false;
  let inString = false;
  let stringChar = '';
  let currentTag = '';
  let i = 0;

  while (i < xml.length) {
    const char = xml[i];
    const nextChar = xml[i + 1] || '';

    if (inString) {
      formatted += char;
      if (char === stringChar && xml[i - 1] !== '\\') {
        inString = false;
      }
      i++;
      continue;
    }

    if (char === '"' || char === "'") {
      formatted += char;
      inString = true;
      stringChar = char;
      i++;
      continue;
    }

    // Processing instruction
    if (char === '<' && nextChar === '?') {
      let j = i;
      while (j < xml.length && !(xml[j] === '?' && xml[j + 1] === '>')) {
        formatted += xml[j];
        j++;
      }
      if (j < xml.length) {
        formatted += '?>';
        formatted += '\n';
        i = j + 2;
      } else {
        formatted += xml.substring(i);
        break;
      }
      continue;
    }

    // Comment
    if (char === '<' && xml.substring(i, i + 4) === '<!--') {
      let j = i;
      while (j < xml.length && !(xml[j] === '-' && xml[j + 1] === '-' && xml[j + 2] === '>')) {
        formatted += xml[j];
        j++;
      }
      if (j < xml.length) {
        formatted += '-->';
        formatted += '\n';
        formatted += indent.repeat(depth);
        i = j + 3;
      } else {
        formatted += xml.substring(i);
        break;
      }
      continue;
    }

    // CDATA
    if (char === '<' && xml.substring(i, i + 9) === '<![CDATA[') {
      let j = i;
      while (j < xml.length && !(xml[j] === ']' && xml[j + 1] === ']' && xml[j + 2] === '>')) {
        formatted += xml[j];
        j++;
      }
      if (j < xml.length) {
        formatted += ']]>';
        i = j + 3;
      } else {
        formatted += xml.substring(i);
        break;
      }
      continue;
    }

    if (char === '<' && nextChar !== '/') {
      // Opening tag
      if (formatted.length > 0 && !formatted.endsWith('\n') && !formatted.endsWith(' ')) {
        formatted += '\n';
      }
      formatted += indent.repeat(depth);

      let j = i + 1;
      let tagName = '';
      while (j < xml.length && xml[j] !== '>' && xml[j] !== ' ' && xml[j] !== '/' && xml[j] !== '\n' && xml[j] !== '\t') {
        tagName += xml[j];
        j++;
      }

      // Check if self-closing
      let isSelfClosing = false;
      while (j < xml.length && xml[j] !== '>') {
        if (xml[j] === '/' && xml[j + 1] === '>') {
          isSelfClosing = true;
        }
        j++;
      }

      if (!isSelfClosing) {
        depth++;
      }

      formatted += char;
      i++;
      continue;
    }

    if (char === '<' && nextChar === '/') {
      // Closing tag
      depth = Math.max(0, depth - 1);
      if (!formatted.endsWith('\n') && !formatted.endsWith('>')) {
        formatted += '\n';
        formatted += indent.repeat(depth);
      } else if (formatted.endsWith('>')) {
        formatted += '\n';
        formatted += indent.repeat(depth);
      }
      formatted += char;
      i++;
      continue;
    }

    if (char === '>' && xml.substring(i - 2, i) !== '?>' && xml.substring(i - 3, i) !== '-->') {
      formatted += char;
      if (i + 1 < xml.length && xml[i + 1] !== '\n' && xml[i + 1] !== '<') {
        // Text content follows
      }
      i++;
      continue;
    }

    // Skip whitespace between tags
    if (char === ' ' || char === '\t' || char === '\n' || char === '\r') {
      if (formatted.length > 0 && !/[\s<]$/.test(formatted.charAt(formatted.length - 1))) {
        formatted += char;
      }
      i++;
      continue;
    }

    formatted += char;
    i++;
  }

  return formatted.trim();
}

// Minify XML
function minifyXML(xml) {
  return xml
    .replace(/<!--[\s\S]*?-->/g, '') // Remove comments
    .replace(/<\?xml[^?]*\?>/gi, '') // Remove XML declaration (will add back)
    .replace(/>\s+</g, '><') // Remove whitespace between tags
    .replace(/\s+/g, ' ') // Collapse whitespace
    .trim()
    .replace(/^/, '<?xml version="1.0" encoding="UTF-8"?>'); // Add declaration
}

// Get XML statistics
function getXMLStats(xml) {
  return {
    totalLength: xml.length,
    lineCount: xml.split('\n').length,
    tagCount: (xml.match(/<[^\/!][^>]*>/g) || []).length,
    closingTagCount: (xml.match(/<\/[^>]+>/g) || []).length,
    selfClosingCount: (xml.match(/\/>/g) || []).length,
    attributeCount: (xml.match(/\s+[a-zA-Z_:][a-zA-Z0-9_:.]*\s*=/g) || []).length,
    commentCount: (xml.match(/<!--[\s\S]*?-->/g) || []).length,
    cdataCount: (xml.match(/<!\[CDATA\[[\s\S]*?\]\]>/g) || []).length,
    processingInstructionCount: (xml.match(/<\?[^?]*\?>/g) || []).length
  };
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { action, xml, options = {} } = req.body;

    if (!xml || typeof xml !== 'string') {
      return res.status(400).json({
        error: 'Missing or invalid XML input',
        details: 'XML content is required'
      });
    }

    switch (action) {
      case 'format': {
        const formatted = formatXML(xml, options.indent || '  ');
        return res.status(200).json({
          success: true,
          result: formatted,
          action: 'format',
          stats: {
            originalLength: xml.length,
            formattedLength: formatted.length,
            lines: formatted.split('\n').length
          }
        });
      }

      case 'validate': {
        const parsed = parseXML(xml);
        const stats = getXMLStats(xml);

        if (parsed.valid) {
          // Extract root element
          const rootMatch = xml.match(/<([a-zA-Z_][a-zA-Z0-9_:]*)(\s|>)/);
          const rootElement = rootMatch ? rootMatch[1] : 'unknown';

          return res.status(200).json({
            success: true,
            valid: true,
            message: 'XML is valid',
            rootElement,
            stats
          });
        } else {
          return res.status(200).json({
            success: true,
            valid: false,
            errors: parsed.errors,
            stats,
            suggestions: [
              'Check for mismatched opening and closing tags',
              'Ensure all tags are properly closed',
              'Verify attribute values are quoted',
              'Check for special characters in text content'
            ]
          });
        }
      }

      case 'minify': {
        const minified = minifyXML(xml);
        const savings = xml.length - minified.length;
        const percentage = xml.length > 0 ? ((savings / xml.length) * 100).toFixed(1) : '0';

        return res.status(200).json({
          success: true,
          result: minified,
          action: 'minify',
          stats: {
            originalLength: xml.length,
            minifiedLength: minified.length,
            savings,
            percentage: `${percentage}%`
          }
        });
      }

      case 'stats': {
        return res.status(200).json({
          success: true,
          stats: getXMLStats(xml)
        });
      }

      default:
        return res.status(400).json({
          error: 'Invalid action',
          validActions: ['format', 'validate', 'minify', 'stats']
        });
    }
  } catch (error) {
    console.error('XML Processing Error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
};
