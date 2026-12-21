
interface casterProps{
    profile_path:string,
    id:string,
    name:string,
    character:string

}

interface CastProps {
    caster: casterProps;
}

const Card: React.FC<CastProps> = ({ caster }) => {
    let imglink = '';
    const AltImg = 'https://i.ibb.co/qN55V5Z/360-F-64676383-Ldbmhi-NM6-Ypzb3-FM4-PPu-FP9r-He7ri8-Ju.jpg';
    if(caster.profile_path)
    {
        imglink = `https://image.tmdb.org/t/p/w200${caster.profile_path}`;
    }else{imglink = AltImg};
    let profilePage = '';
    if(caster.id)
    {
        profilePage=`https://www.themoviedb.org/person/${caster.id}`;
    }
    return(
        <a href={profilePage} target="_blank" rel="noopener noreferrer" className="flex flex-col p-2 rounded-lg text-center items-center hover:bg-base-content/10 transition-colors w-[7.25rem] sm:w-[8.25rem]">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-base-200 ring-1 ring-base-content/10 shrink-0">
                <img
                  src={imglink}
                  alt={caster.name}
                  className="w-full h-full object-cover object-top"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = AltImg;
                  }}
                />
            </div>
            <p className="text-xs sm:text-sm font-semibold text-base-content mt-2 w-full leading-snug line-clamp-2">{caster.name}</p>
            {caster.character ? (
              <p className="text-xs text-base-content/65 mt-0.5 w-full leading-snug line-clamp-2">{caster.character}</p>
            ) : null}
        </a>
    )
};

export default Card;