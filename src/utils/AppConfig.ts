export const AppConfig = {
    author: "Ramkarthik Krishnamurthy",
    title: "Ramkarthik Krishnamurthy - This is my personal website",
    description: "Ramkarthik is a software engineer and he writes notes, essays, and code.",
    image: "/images/social-1.png",
    twitter: "@Ramkarthik",
    site: "https://kramkarthik.com/",
    pages: [{
        name: "Blog",
        link: "/blog"
    }, {
        name: "Projects",
        link: "/projects"
    }, {
        name: "Lists",
        link: "/lists"
    }, {
        name: "About",
        link: "/about"
    }],

    projects: [{
        name: "Markdown Viewer",
        link: "/utils/markdown-viewer",
        summary: "Open a .md or .mdx file and read it as a clean article, with a table of contents and section navigation. Files are handled entirely on your device."
    },{
        name: "Blogosphere",
        link: "https://blogosphere.app/",
        summary: "Social media platforms deprioritize external links which makes it harder to find interesting blog posts. Blogosphere aggregates posts from over 1,000 blogs written by real humans."
    }, {
        name: "glace",
        link: "https://github.com/ramkarthik/glace",
        summary: "An easy to use, high performance framework to quickly build APIs for the Gleam programming language."
    }, {
        name: "HackerNews Deck",
        link: "https://hackernewsdeck.vercel.app/",
        summary: "A cleaner and more efficient way to browse HackerNews."
    }]
}
