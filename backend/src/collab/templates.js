/**
 * Starter code for each language, used to seed a new room's shared document.
 * Keep in step with frontend/src/constants/languages.js (the editor's "Reset to template").
 */
export const DEFAULT_LANGUAGE = 'javascript';

export const CODE_TEMPLATES = Object.freeze({
  javascript: `// Welcome to CodeSync!
function greet(name) {
  return \`Hello, \${name}!\`;
}

console.log(greet('world'));
`,
  python: `# Welcome to CodeSync!
def greet(name):
    return f"Hello, {name}!"


if __name__ == "__main__":
    print(greet("world"))
`,
  cpp: `// Welcome to CodeSync!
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
  java: `// Welcome to CodeSync!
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
});

export const LANGUAGE_IDS = Object.freeze(Object.keys(CODE_TEMPLATES));
