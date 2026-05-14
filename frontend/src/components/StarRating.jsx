import { Star, StarHalf } from 'lucide-react';

export default function StarRating({ rating, size = 16 }) {
    const stars = [];
    const fullStars = Math.floor(rating || 0);
    const hasHalfStar = (rating || 0) % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
        if (i < fullStars) {
            stars.push(<Star key={i} size={size} fill="#fbbf24" color="#fbbf24" />);
        } else if (i === fullStars && hasHalfStar) {
            stars.push(<StarHalf key={i} size={size} fill="#fbbf24" color="#fbbf24" />);
        } else {
            stars.push(<Star key={i} size={size} color="#d1d5db" />);
        }
    }

    return <div style={{ display: 'flex', gap: '2px' }}>{stars}</div>;
}
