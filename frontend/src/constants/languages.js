/**
 * Languages the editor supports. `monaco` is Monaco's language id; `canFormat` is true
 * only where Monaco ships a formatter (JavaScript). Templates are starter code.
 */
export const LANGUAGES = [
  {
    id: 'javascript',
    label: 'JavaScript',
    short: 'JS',
    monaco: 'javascript',
    extension: 'js',
    color: '#facc15',
    canFormat: true,
    tabSize: 2,
    template: `// Welcome to CodeSync!
function greet(name) {
  return \`Hello, \${name}!\`;
}

console.log(greet('world'));
`,
  },
  {
    id: 'python',
    label: 'Python',
    short: 'PY',
    monaco: 'python',
    extension: 'py',
    color: '#60a5fa',
    canFormat: false,
    tabSize: 4,
    template: `# Welcome to CodeSync!
def greet(name):
    return f"Hello, {name}!"


if __name__ == "__main__":
    print(greet("world"))
`,
  },
  {
    id: 'cpp',
    label: 'C++',
    short: 'C++',
    monaco: 'cpp',
    extension: 'cpp',
    color: '#f472b6',
    canFormat: false,
    tabSize: 4,
    template: `// Welcome to CodeSync!
#include <iostream>
#include <string>

std::string greet(const std::string& name) {
    return "Hello, " + name + "!";
}

int main() {
    std::cout << greet("world") << std::endl;
    return 0;
}
`,
  },
  {
    id: 'java',
    label: 'Java',
    short: 'JV',
    monaco: 'java',
    extension: 'java',
    color: '#fb923c',
    canFormat: false,
    tabSize: 4,
    template: `// Welcome to CodeSync!
// Keep the class name "Main" so the code can run later.
public class Main {
    static String greet(String name) {
        return "Hello, " + name + "!";
    }

    public static void main(String[] args) {
        System.out.println(greet("world"));
    }
}
`,
  },
];

export const DEFAULT_LANGUAGE = 'javascript';

export const getLanguage = (id) => LANGUAGES.find((l) => l.id === id) ?? LANGUAGES[0];

/** File name for downloads. Java files must be named after their public class. */
export const downloadFileName = (languageId, roomId) => {
  const lang = getLanguage(languageId);
  return lang.id === 'java' ? 'Main.java' : `codesync-${roomId}.${lang.extension}`;
};
