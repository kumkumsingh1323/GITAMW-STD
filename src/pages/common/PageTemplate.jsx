import React from 'react';
import './PageTemplate.css';

export default function PageTemplate({ title }) {
  return (
    <div className="page-template animate-fade-in">
      <h1>{title}</h1>
      <p>This is the {title} page. Content will be added soon.</p>
    </div>
  );
}
