import { useState, useEffect } from "react";
import { Asset } from "@/hooks/useAssets";

type AssetModalProps = {
  isOpen: boolean;

  setIsOpen: React.Dispatch<
    React.SetStateAction<boolean>
  >;

  assets: Asset[];

  setAssets: React.Dispatch<
    React.SetStateAction<Asset[]>
  >;

  editingId: number | null;

  setEditingId: React.Dispatch<
    React.SetStateAction<number | null>
  >;
};

export default function AssetModal({
    isOpen,
    setIsOpen,
    assets,
    setAssets,
    editingId,
    setEditingId,
}: AssetModalProps) {

    const [name, setName] = useState("");
    const [type, setType] = useState("Gold");
    const [value, setValue] = useState("");

    useEffect(() => {

        const editingAsset = assets.find(
            (asset) => asset.id === editingId
        );

        if (editingId !== null && editingAsset) {

            setName(editingAsset.name);

            setType(editingAsset.type);

            setValue(
                editingAsset.value.toString()
            );

        } else {

            setName("");

            setType("Gold");

            setValue("");

        }

    }, [editingId, assets, isOpen]);
    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setEditingId(null);
                setIsOpen(false);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isOpen, setEditingId, setIsOpen]);

    function handleClose() {

        setEditingId(null);

        setIsOpen(false);

    }

    function handleSave() {

        if (!name || !value) return;

        if (editingId !== null) {

            setAssets((prev) =>

                prev.map((asset) =>

                    asset.id === editingId
                        ? {
                            ...asset,
                            name,
                            type,
                            value: Number(value),
                        }
                        : asset

                )

            );

        } else {

            setAssets((prev) => [

                ...prev,

                {
                    id: Date.now(),

                    name,
                    type,
                    value: Number(value),
                }
            ]);

        }

        setName("");
        setType("Gold");
        setValue("");

        setEditingId(null);

        setIsOpen(false);

    }

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
        onClick={handleClose}
        className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-3 sm:p-6"
    >
        <div 
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={editingId !== null ? "Edit Asset" : "Add Asset"}
            className="relative max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-neutral-700 bg-neutral-900 p-4 shadow-2xl sm:max-h-[calc(100dvh-3rem)] sm:p-6"
        >
            <h2 className="mb-6 text-2xl font-bold">

                {editingId !== null
                    ? "Edit Asset"
                    : "Add Asset"}

            </h2>

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    handleSave();
                }}
            >

                <div className="mb-5">

                    <label className="mb-2 block text-sm">
                        Asset Name
                    </label>

                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="
                        w-full
                        rounded-xl
                        border
                        border-neutral-700
                        bg-neutral-800
                        p-3
                        transition-all
                        duration-300
                        focus:outline-none
                        focus:ring-2
                        focus:ring-emerald-500
                        focus:border-emerald-500
                        "                    
                        placeholder="Gold"
                    />

                    <div className="mb-5">
                        <label className="mb-2 block text-sm">
                            Asset Type 
                        </label>
        
                        <select
                            value={type}
                            onChange={(e) => setType(e.target.value)}
                            className="
                            w-full
                            rounded-xl
                            border
                            border-neutral-700
                            bg-neutral-800
                            p-3
                            transition-all
                            duration-300
                            focus:outline-none
                            focus:ring-2
                            focus:ring-emerald-500
                            focus:border-emerald-500
                            "                
                        >

                            <option>Gold</option>
                            <option>Crypto</option>
                            <option>Cash</option>
                            <option>Stock</option>
                            <option>Bank</option>

                        </select>

                    </div>

                    <div className="mb-6">

                        <label className="mb-2 block text-sm">
                            Value
                        </label>

                        <input
                            type="number"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            className="
                            w-full
                            rounded-xl
                            border
                            border-neutral-700
                            bg-neutral-800
                            p-3
                            transition-all
                            duration-300
                            focus:outline-none
                            focus:ring-2
                            focus:ring-emerald-500
                            focus:border-emerald-500
                            "                    
                            placeholder="250000"
                        />

                    </div>

                    <div className="flex justify-end gap-3">

                        <button
                            type="submit"
                            className="rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-black"
                        >
                            {editingId !== null
                                ? "Update Asset"
                                : "+Add Asset"}
                                
                        </button>

                    </div>

                </div>

            </form>

        </div>

    </div>
  );
}