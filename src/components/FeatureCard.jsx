
export default function FeatureCard({icon, title, text}){

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:shadow-md transition">

      <p className="text-2xl mb-2">{icon}</p>
      <h3 className="font-bold mb-1">{title}</h3>
      <p className="text-gray-600 text-sm">{text}</p>

    </div>
  );
}