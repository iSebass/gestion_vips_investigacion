"use client"

import * as React from "react"
import { useState, useRef, useEffect } from "react"
import { X, Search } from "lucide-react"
import { cn } from "@/lib/utils" // Fallback to inline if missing, but typically we have something

export interface Option {
  id: string | number
  label: string
}

interface MultiSelectSearchProps {
  options: Option[]
  selectedValues: (string | number)[]
  onChange: (values: (string | number)[]) => void
  placeholder?: string
}

export function MultiSelectSearch({ options, selectedValues, onChange, placeholder = "Buscar..." }: MultiSelectSearchProps) {
  const [query, setQuery] = useState("")
  const [isOpen, setIsOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)

  // Filter options based on query
  const filteredOptions = options.filter(option => 
    option.label.toLowerCase().includes(query.toLowerCase())
  )

  // Options that are currently selected
  const selectedOptions = options.filter(opt => selectedValues.includes(opt.id))

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [wrapperRef])

  const toggleOption = (id: string | number) => {
    if (selectedValues.includes(id)) {
      onChange(selectedValues.filter(val => val !== id))
    } else {
      onChange([...selectedValues, id])
    }
    // Opcional: limpiar query al seleccionar
    setQuery("")
  }

  const removeOption = (e: React.MouseEvent, id: string | number) => {
    e.stopPropagation()
    onChange(selectedValues.filter(val => val !== id))
  }

  return (
    <div className="relative w-full" ref={wrapperRef}>
      {/* Container de Chips y Search */}
      <div 
        className="flex flex-wrap items-center gap-2 min-h-10 w-full rounded-md border border-gray-200/20 bg-black/5 dark:bg-white/5 p-2 text-sm backdrop-blur-md focus-within:ring-2 focus-within:ring-blue-500 transition-all cursor-text"
        onClick={() => setIsOpen(true)}
      >
        {selectedOptions.map(option => (
          <span 
            key={option.id} 
            className="flex items-center gap-1 rounded-full bg-blue-500/20 text-blue-700 dark:text-blue-300 px-2 py-1 text-xs"
          >
            {option.label}
            <button
              type="button"
              className="rounded-full hover:bg-blue-500/30 p-0.5 transition-colors"
              onClick={(e) => removeOption(e, option.id)}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <div className="flex items-center flex-1 min-w-[120px]">
          <Search className="h-4 w-4 text-gray-400 mr-2" />
          <input
            type="text"
            className="flex-1 bg-transparent outline-none placeholder:text-gray-500 text-sm"
            placeholder={selectedOptions.length === 0 ? placeholder : "Buscar más..."}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setIsOpen(true)
            }}
            onFocus={() => setIsOpen(true)}
          />
        </div>
      </div>

      {/* Dropdown de opciones */}
      {isOpen && (
        <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border border-gray-200/20 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl shadow-lg p-1">
          {filteredOptions.length === 0 ? (
            <div className="p-2 text-sm text-gray-500 text-center">No se encontraron resultados.</div>
          ) : (
            filteredOptions.map(option => {
              const isSelected = selectedValues.includes(option.id)
              return (
                <div
                  key={option.id}
                  className={`cursor-pointer rounded-sm px-3 py-2 text-sm transition-colors ${
                    isSelected 
                      ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium" 
                      : "hover:bg-gray-100 dark:hover:bg-white/10"
                  }`}
                  onClick={() => toggleOption(option.id)}
                >
                  {option.label}
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
