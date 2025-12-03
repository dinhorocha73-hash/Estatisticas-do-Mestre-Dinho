import React from 'react';

interface IconProps extends React.SVGProps<SVGSVGElement> {}

export const CloverIcon: React.FC<IconProps> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M14.6 12.2c.4 1.7 1.8 3 3.6 2.8 2.2-.2 3.8-2.3 3.4-4.5-.4-2.2-2.3-3.7-4.5-3.4-1.7.3-3 1.7-3.4 3.4h-3.4c-.4-1.7-1.8-3-3.6-2.8-2.2.2-3.8 2.3-3.4 4.5.4 2.2 2.3 3.7 4.5 3.4 1.7-.3 3-1.7 3.4-3.4h3.4zM12 12c0 2.8-2.2 5-5 5-2.8 0-5-2.2-5-5s2.2-5 5-5c2.8 0 5 2.2 5 5zm5 0c0 2.8-2.2 5-5 5v3c0 .6.4 1 1 1s1-.4 1-1v-2h2c2.8 0 5-2.2 5-5 0-2.8-2.2-5-5-5v-2c0-.6-.4-1-1-1s-1 .4-1 1v2h-2c-2.8 0-5 2.2-5 5z" />
    <path fillRule="evenodd" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" clipRule="evenodd" opacity="0.2"/>
  </svg>
);

export const SparklesIcon: React.FC<IconProps> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path fillRule="evenodd" d="M9 4.5a.75.75 0 01.721.544l.813 2.846a3.75 3.75 0 002.576 2.576l2.846.813a.75.75 0 010 1.442l-2.846.813a3.75 3.75 0 00-2.576 2.576l-.813 2.846a.75.75 0 01-1.442 0l-.813-2.846a3.75 3.75 0 00-2.576-2.576l-2.846-.813a.75.75 0 010-1.442l2.846-.813a3.75 3.75 0 002.576-2.576l.813-2.846A.75.75 0 019 4.5zM6.97 15.03a.75.75 0 01.719.545l.315 1.102c.19.667.691 1.168 1.359 1.358l1.102.315a.75.75 0 010 1.442l-1.102.315c-.667.19-1.168.691-1.358 1.359l-.315 1.102a.75.75 0 01-1.442 0l-.315-1.102a1.875 1.875 0 00-1.358-1.359l-1.102-.315a.75.75 0 010-1.442l1.102-.315a1.875 1.875 0 001.358-1.358l.315-1.102a.75.75 0 01.72-.545zM12 0a.75.75 0 01.72.545l.315 1.102c.19.667.691 1.168 1.358 1.359l1.102.315a.75.75 0 010 1.442l-1.102.315c-.667.19-1.168.691-1.358 1.359l-.315 1.102a.75.75 0 01-1.442 0l-.315-1.102a1.875 1.875 0 00-1.358-1.359l-1.102-.315a.75.75 0 010-1.442l1.102-.315a1.875 1.875 0 001.358-1.358l.315-1.102A.75.75 0 0112 0z" clipRule="evenodd" />
  </svg>
);

export const DiceIcon: React.FC<IconProps> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
  </svg>
);

export const SearchIcon: React.FC<IconProps> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="11" cy="11" r="8"></circle>
    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
  </svg>
);

export const TicketIcon: React.FC<IconProps> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path fillRule="evenodd" d="M1.5 6a2.25 2.25 0 012.25-2.25h16.5A2.25 2.25 0 0122.5 6v12a2.25 2.25 0 01-2.25 2.25H3.75A2.25 2.25 0 011.5 18V6zM3 16.06V18c0 .414.336.75.75.75h16.5A.75.75 0 0021 18v-1.94c-2.69 0-5.068-.588-6.992-1.637-.624-.34-1.344-.537-2.09-.537-2.652 0-5.087.94-7.051 2.515C4.384 16.713 3.719 16.345 3 16.059zm0-1.758c1.332-1.306 3.109-2.091 5.045-2.091 1.096 0 2.15.228 3.125.642 1.605.69 3.513 1.137 5.58 1.137 1.545 0 3.018-.25 4.375-.713V6.75A.75.75 0 0020.25 6H3.75A.75.75 0 003 6.75v7.552z" clipRule="evenodd" />
  </svg>
);
