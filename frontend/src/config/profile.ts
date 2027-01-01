/**
 * Public developer profile for the PawLens website.
 */

export interface Profile {
  name: string
  headline: string
  location: string
  photo: string
  bio: string[]
  skills: { group: string; items: string[] }[]
  experience: { title: string; org: string; period: string; description: string }[]
  education: { title: string; org: string; period: string; description: string }[]
  projects: { name: string; description: string; url: string }[]
  links: { label: string; url: string }[]
  email: string
  cvUrl: string
}

export const profile: Profile = {
  name: 'Mohammadreza Shavandi',

  headline: 'Computer Science Student | AI & Machine Learning Enthusiast',

  location: 'Iran',

  photo: '',

  bio: [
    'I am a Computer Science student at Kharazmi University, Iran, with a strong interest in Artificial Intelligence, Machine Learning, Deep Learning, and Computer Vision.',
    'I enjoy algorithmic problems and mathematics, and I work with large language models (LLMs) and retrieval-augmented generation (RAG).',

    'I enjoy building practical projects, experimenting with machine learning models, and exploring how AI can solve real-world problems. Most of my experience comes from self-directed projects and continuous learning.',

    'My current focus is on developing my skills in Machine Learning and Computer Vision, while expanding my knowledge of modern AI technologies and software development.'
  ],

  skills: [
    { group: 'Large Language Models & RAG', items: ['Large Language Models (LLMs)', 'Retrieval-Augmented Generation (RAG)'] },
    {
      group: 'Programming Languages',
      items: ['Python', 'Java', 'JavaScript', 'HTML', 'CSS']
    },
    {
      group: 'Machine Learning & Deep Learning',
      items: ['NumPy', 'Pandas', 'Scikit-learn', 'TensorFlow', 'PyTorch', 'Keras']
    },
    {
      group: 'Computer Vision',
      items: ['OpenCV', 'YOLO', 'Image Classification', 'Object Detection', 'Image Processing']
    },
    {
      group: 'Data Analysis & Visualization',
      items: ['Matplotlib', 'Seaborn', 'SQL', 'Power BI', 'Excel']
    },
    {
      group: 'Web Development',
      items: ['FastAPI', 'HTML5', 'CSS3', 'WordPress', 'Streamlit']
    },
    {
      group: 'Tools & Technologies',
      items: ['Git', 'GitHub', 'Docker', 'Linux', 'VS Code', 'Jupyter Notebook', 'Google Colab', 'PyCharm', 'LaTeX']
    },
    {
      group: 'Computer Science',
      items: ['Data Structures', 'Algorithms', 'Object-Oriented Programming', 'Problem Solving', 'Complexity Analysis']
    }
  ],

  experience: [],

  education: [
    {
      title: 'Computer Science Student',
      org: 'Kharazmi University, Iran',
      period: '',
      description: 'Studying computer science with a particular interest in Artificial Intelligence, Machine Learning, and Computer Vision.'
    }
  ],

  projects: [
    {
      name: 'PawLens – Dog Breed Classification',
      description: 'An AI-powered web application that classifies 120 dog breeds using a fine-tuned EfficientNet-B0 model. Includes an ONNX inference pipeline, FastAPI backend, and React frontend.',
      url: ''
    },
    {
      name: 'YOLO Object Detection',
      description: 'A computer vision project focused on object detection using YOLO, including bounding-box predictions and experimentation with model fine-tuning.',
      url: ''
    }
  ],

  links: [
    { label: 'Instagram', url: 'https://instagram.com/mohammadrezashavandi' },
    {
      label: 'GitHub',
      url: 'https://github.com/MohammadrezaShavandi'
    }
  ],

  email: 'mohammadrezashavandi759@gmail.com',

  cvUrl: ''
}
