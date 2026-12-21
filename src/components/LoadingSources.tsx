import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

export interface SourceInfoState {
    ID: string;
    status: string;
    per: number;
    discovered: boolean;
    embedID: string;
    embedSource: string;
    found: boolean;
}

export interface SourceStatus {
    status: string;
    per: number;
}

interface SourceProps {
    sourceIds: string[];
    sourceInfo: SourceInfoState;
    sourceStatuses: Record<string, SourceStatus>;
    gotLink: boolean;
}

const formatStatusLabel = (status: string): string => {
    switch (status) {
        case 'notfound':
            return 'not found';
        case 'failure':
            return 'failed';
        case 'success':
            return 'ready';
        default:
            return '';
    }
};

const ProgressRing: React.FC<{ value: number; size?: number }> = ({ value, size = 24 }) => {
    const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
    const strokeWidth = 3;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const isIndeterminate = clamped === 0;
    const dashOffset = isIndeterminate
        ? circumference * 0.72
        : circumference * (1 - clamped / 100);

    return (
        <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className={isIndeterminate ? 'animate-spin' : '-rotate-90'}
            role="progressbar"
            aria-valuenow={Math.round(clamped)}
            aria-valuemin={0}
            aria-valuemax={100}
        >
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="rgba(255, 255, 255, 0.18)"
                strokeWidth={strokeWidth}
            />
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-200"
            />
        </svg>
    );
};

const CheckIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="#4ee54d"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
);

const ErrorIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="#ff4d4d"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <circle cx="12" cy="12" r="10" />
        <line x1="15" y1="9" x2="9" y2="15" />
        <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
);

const LoadingSources: React.FC<SourceProps> = ({ sourceIds, sourceInfo, sourceStatuses, gotLink }) => {
    const viewportRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
    const [translateX, setTranslateX] = useState(0);
    const [enableTransition, setEnableTransition] = useState(false);

    const activeIndex = useMemo(() => {
        const idx = sourceIds.indexOf(sourceInfo.ID);
        return idx !== -1 ? idx : 0;
    }, [sourceIds, sourceInfo.ID]);

    const updatePosition = useCallback(() => {
        const viewport = viewportRef.current;
        const activeEl = itemRefs.current[activeIndex];
        if (!viewport || !activeEl) return;

        const viewportCenter = viewport.clientWidth / 2;
        const activeCenter = activeEl.offsetLeft + activeEl.offsetWidth / 2;
        setTranslateX(viewportCenter - activeCenter);
    }, [activeIndex]);

    useLayoutEffect(() => {
        if (sourceIds.length === 0) return;
        updatePosition();
    }, [updatePosition, sourceIds.length, sourceStatuses, sourceInfo.discovered, sourceInfo.embedID]);

    useEffect(() => {
        if (sourceIds.length === 0) {
            setEnableTransition(false);
            return;
        }
        const frame = requestAnimationFrame(() => setEnableTransition(true));
        return () => cancelAnimationFrame(frame);
    }, [sourceIds.length]);

    useEffect(() => {
        const viewport = viewportRef.current;
        const track = trackRef.current;
        if (!viewport && !track) return;

        const observer = new ResizeObserver(() => {
            updatePosition();
        });
        if (viewport) observer.observe(viewport);
        if (track) observer.observe(track);

        return () => observer.disconnect();
    }, [updatePosition, sourceIds.length]);

    return (
        <div className="flex flex-col justify-center items-center w-full h-full overflow-hidden">
            <div className="flex flex-row items-center justify-center gap-3 text-xl sm:text-2xl font-bold text-white mb-2">
                <h1>{gotLink ? 'Stream found' : 'Fetching results'}</h1>
                {gotLink ? (
                    <CheckIcon size={24} />
                ) : (
                    <span className="loading loading-ring loading-lg"></span>
                )}
            </div>

            {sourceIds.length > 0 && (
                <div
                    ref={viewportRef}
                    className="relative w-full overflow-hidden py-16 sm:py-20"
                    style={{
                        maskImage: 'linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)',
                        WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)',
                    }}
                >
                    <div
                        ref={trackRef}
                        className={`relative flex flex-row items-center gap-6 sm:gap-10 w-max will-change-transform ${
                            enableTransition ? 'transition-transform duration-500 ease-out' : ''
                        }`}
                        style={{ transform: `translateX(${translateX}px)` }}
                    >
                        {sourceIds.map((sourceID, index) => {
                            const isActive = index === activeIndex;
                            const isEmbedSource =
                                sourceInfo.discovered && sourceInfo.embedSource === sourceID;
                            const entry = sourceStatuses[sourceID];
                            const status = entry?.status ?? '';
                            const per = entry?.per ?? 0;
                            const isFailed = status === 'notfound' || status === 'failure';
                            const isSuccess = status === 'success' || (gotLink && isActive && !isEmbedSource);
                            const isPast = !isActive && index < activeIndex;
                            const statusLabel = formatStatusLabel(status);

                            return (
                                <div
                                    key={sourceID}
                                    ref={el => {
                                        itemRefs.current[index] = el;
                                    }}
                                    className={`relative shrink-0 flex flex-col items-center justify-center origin-center transition-all duration-500 ease-out ${
                                        isActive
                                            ? 'opacity-100 scale-110'
                                            : 'opacity-40 scale-90'
                                    }`}
                                >
                                    <div
                                        className={`flex flex-row items-center justify-center gap-3 rounded-xl px-5 py-3 sm:px-7 sm:py-4 border transition-colors duration-500 ${
                                            isActive
                                                ? 'bg-white/10 border-white/15 backdrop-blur-sm shadow-lg'
                                                : 'bg-transparent border-transparent'
                                        }`}
                                    >
                                        <div className="w-6 h-6 shrink-0 flex items-center justify-center text-white/90">
                                            {isSuccess || (isEmbedSource && isActive) ? (
                                                <CheckIcon size={22} />
                                            ) : isFailed || isPast ? (
                                                <ErrorIcon size={22} />
                                            ) : isActive ? (
                                                <ProgressRing value={per} size={22} />
                                            ) : (
                                                <span className="w-2 h-2 rounded-full bg-white/30" />
                                            )}
                                        </div>

                                        <div className="flex flex-col items-start leading-tight whitespace-nowrap">
                                            <p className="text-lg sm:text-2xl font-medium text-white">
                                                {sourceID}
                                            </p>
                                            {statusLabel && (
                                                <span
                                                    className={`text-xs sm:text-sm font-normal ${
                                                        isSuccess
                                                            ? 'text-green-400/80'
                                                            : isFailed
                                                            ? 'text-red-400/80'
                                                            : 'text-gray-400'
                                                    }`}
                                                >
                                                    {statusLabel}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {isEmbedSource && sourceInfo.embedID && (
                                        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 flex flex-row items-center gap-2.5 rounded-lg bg-base-200/90 border border-white/10 px-4 py-2 text-sm sm:text-base text-white/90 whitespace-nowrap shadow-md">
                                            <div className="w-5 h-5 shrink-0 flex items-center justify-center text-white/90">
                                                {gotLink ? (
                                                    <CheckIcon size={18} />
                                                ) : (
                                                    <ProgressRing value={sourceInfo.per} size={18} />
                                                )}
                                            </div>
                                            <span>{sourceInfo.embedID}</span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default LoadingSources;

