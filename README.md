# 🚀 Website Agent - AI-Powered Website Builder

> An intelligent Node.js CLI tool that generates beautiful, modern, production-ready websites using local LLM (Ollama). Ask in plain English, get a complete website in seconds!

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-ISC-green.svg)
![Node](https://img.shields.io/badge/node-%3E%3D14.0.0-brightgreen.svg)

---

## ✨ Features

- **AI-Powered Generation**: Uses Ollama's Llama 3.2 model to generate websites from natural language descriptions
- **Beautiful, Modern Designs**: Creates responsive, production-ready websites with:
  - Clean navigation headers
  - Hero sections with CTAs
  - Card/grid layouts
  - Professional spacing and shadows
  - Mobile-responsive design
  - Footer with links and copyright
- **Multiple Website Types**: 
  - Blog sites with post grids
  - Equipment/product showcases
  - Landing pages
  - Custom designs based on your requirements
- **Automatic File Organization**: Generates HTML, CSS, and JavaScript files in proper directory structure
- **Cross-Platform Support**: Works on Windows, macOS, and Linux
- **Interactive CLI**: Simple prompt-based interface for easy use

---

## 📋 Prerequisites

Before you get started, ensure you have:

- **Node.js** (v14.0.0 or higher) - [Download here](https://nodejs.org/)
- **Ollama** running locally with Llama 3.2 model
  - [Install Ollama](https://ollama.ai)
  - Run: `ollama pull llama3.2:latest`
  - Start Ollama: `ollama serve` (default runs on `http://127.0.0.1:11434`)

---

## 🚀 Quick Start

### 1. Clone & Setup

```bash
git clone <repository-url>
cd Apna_Cursor
npm install
```

### 2. Start Ollama (in a separate terminal)

```bash
ollama serve
```

Then pull the model:
```bash
ollama pull llama3.2:latest
```

### 3. Run the Website Agent

```bash
node website_agent.js
```

### 4. Create Your Website

When prompted, describe what website you want:

```
What website should I build? --> A modern gym equipment store with product showcase
```

The agent will:
1. Process your request using Ollama
2. Generate HTML, CSS, and JavaScript files
3. Create proper directory structure
4. Save all files to disk

Open `index.html` in your browser to view the result!

---

## 💡 Usage Examples

Try these prompts to generate different websites:

### Blog Website
```
A beautiful tech blog with dark mode, 5 sample posts, categories sidebar, and modern card design
```

### E-Commerce Product Page
```
Create a gym equipment store homepage with product cards, pricing, testimonials, and a contact form
```

### Landing Page
```
Make a SaaS landing page for a project management tool with features section, pricing tiers, and CTA buttons
```

### Portfolio
```
A minimalist portfolio website for a developer with projects showcase, skills section, and dark theme
```

---

## 📁 Project Structure

```
Apna_Cursor/
├── website_agent.js          # Main CLI application
├── package.json              # Dependencies
├── package-lock.json         # Dependency lock file
├── README.md                 # This file
├── blog/                     # Generated blog website
│   ├── index.html
│   ├── style.css
│   └── script.js
├── gym-equipment/            # Generated gym store website
│   ├── index.html
│   ├── style.css
│   └── script.js
├── modernblog/               # Another blog variant
│   ├── index.html
│   ├── style.css
│   └── script.js
└── try/                      # Experimental files
```

---

## 🔧 Configuration

### Ollama Model
To use a different model, edit `website_agent.js`:

```javascript
const ollamaModel = "llama3.2:latest"; // Change this line
```

Available models:
- `llama3.2:latest` (default) - Balanced, good for web design
- `mistral:latest` - Faster responses
- `neural-chat:latest` - More conversational

### API Endpoint
Default: `http://127.0.0.1:11434/api/generate`

If Ollama is running on a different address, update:
```javascript
const ollamaBase = "http://your-server:11434/api/generate";
```

### Temperature
Controls creativity (0.25 = low, more consistent designs):
```javascript
options: { temperature: 0.25 } // Increase for more creative outputs
```

---

## 📦 Dependencies

- **readline-sync** - Interactive command-line interface
- **fs** - File system operations (built-in)
- **path** - File path utilities (built-in)
- **os** - Operating system detection (built-in)

---

## 🎨 Generated Website Features

All generated websites include:

✅ **Responsive Design**
- Mobile-first approach
- Works on all screen sizes
- Touch-friendly navigation

✅ **Modern Styling**
- Clean typography
- Professional color schemes
- Subtle shadows and spacing

✅ **Essential Sections**
- Navigation header
- Hero section with call-to-action
- Content areas (cards, grids, sections)
- Footer with copyright

✅ **Optimized Code**
- Clean, readable HTML
- Well-organized CSS
- Minimal JavaScript for interactivity

---

## 🐛 Troubleshooting

### Issue: "Could not connect to Ollama"
**Solution**: Ensure Ollama is running
```bash
ollama serve
```

### Issue: "No files detected"
**Solution**: The model response was incomplete. Try:
- Simpler prompts
- Check Ollama server status
- Increase temperature in config for more output

### Issue: "Model not found"
**Solution**: Pull the model first
```bash
ollama pull llama3.2:latest
```

### Issue: Files not being created
**Solution**: Check write permissions in the project directory
```bash
# On Windows
icacls . /grant Users:F /T

# On Linux/Mac
chmod -R 755 .
```

---

## 🤝 Contributing

We welcome contributions! Areas for improvement include:

### 🎯 Ideas for Enhancements

1. **Advanced Features**
   - [ ] Dark mode toggle generation
   - [ ] Animations and transitions
   - [ ] Form handling and validation
   - [ ] Image optimization
   - [ ] SEO metadata generation
   - [ ] Analytics integration

2. **Better Design**
   - [ ] More sophisticated layouts
   - [ ] Advanced color scheme generation
   - [ ] Typography improvements
   - [ ] Accessibility enhancements (WCAG compliance)
   - [ ] Print-friendly styles

3. **Developer Experience**
   - [ ] Preview mode before saving
   - [ ] Interactive design customization
   - [ ] Template library
   - [ ] Version control for generated sites
   - [ ] Export to frameworks (React, Vue, Next.js)
   - [ ] Component reusability

4. **Code Quality**
   - [ ] Unit and integration tests
   - [ ] Better error handling
   - [ ] Logging and debugging tools
   - [ ] Performance optimization
   - [ ] Configuration file support

5. **Documentation**
   - [ ] API documentation
   - [ ] Video tutorials
   - [ ] Advanced examples
   - [ ] Best practices guide

### How to Contribute

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

Please ensure:
- Code is well-commented
- Changes are tested
- Commits have clear messages
- You follow existing code style

---

## 📝 Issues & Bugs

Found a bug? Have a feature request? 

**Please open an issue** with:
- Clear description of the problem
- Steps to reproduce
- Expected vs actual behavior
- Your environment (OS, Node version, Ollama version)
- Screenshots/logs if applicable

---

## 📄 License

This project is licensed under the ISC License - see [LICENSE](LICENSE) file for details.

---

## 🎓 Learning Resources

- [Ollama Documentation](https://github.com/ollama/ollama)
- [Llama 3.2 Model Card](https://huggingface.co/meta-llama/Llama-3.2-70b)
- [Node.js Best Practices](https://nodejs.org/en/docs/)
- [Web Design Principles](https://www.interaction-design.org/)

---

## 🚀 Roadmap

- [ ] v1.1.0 - Template library system
- [ ] v1.2.0 - Web UI for the agent
- [ ] v1.3.0 - Component marketplace
- [ ] v2.0.0 - Multi-model support
- [ ] v2.1.0 - Framework export (React/Vue)

---

## 💬 Support

- Check [existing issues](../../issues)
- Read the [troubleshooting section](#-troubleshooting)
- Ask questions in [discussions](../../discussions)

---

<div align="center">

**Made with ❤️ by the Apna_Cursor team**

[⭐ Star us on GitHub](../../) | [🐛 Report Bug](../../issues/new) | [💡 Request Feature](../../issues/new)

</div>
