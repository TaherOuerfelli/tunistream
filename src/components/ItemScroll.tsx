import React, { useRef } from 'react';

export const ItemScroll: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const scrollRef = useRef<HTMLDivElement>(null);

    const scrollLeft = () => {
        if (scrollRef.current) {
            scrollRef.current.scrollBy({
                left: -scrollRef.current.offsetWidth,
                behavior: 'smooth'
            });
        }
    };

    const scrollRight = () => {
        if (scrollRef.current) {
            scrollRef.current.scrollBy({
                left: scrollRef.current.offsetWidth,
                behavior: 'smooth'
            });
        }
    };

    return (
        <div className="w-full max-w-full flex items-start justify-center overflow-hidden gap-1">
            <button aria-label="Scroll left" className='btn btn-circle btn-ghost btn-sm sm:btn-md shrink-0 mt-8 sm:mt-10' onClick={scrollLeft}>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 sm:w-6 sm:h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
            <div ref={scrollRef} className="flex flex-1 min-w-0 overflow-x-hidden scroll-smooth gap-1">
                {children}
            </div>
            <button aria-label="Scroll right" className='btn btn-circle btn-ghost btn-sm sm:btn-md shrink-0 mt-8 sm:mt-10' onClick={scrollRight}>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 sm:w-6 sm:h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg>
            </button>
        </div>
    );
};
