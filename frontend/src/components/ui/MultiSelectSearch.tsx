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
  singleSelect?: boolean
}

export function MultiSelectSearch({ options, selectedValues, onChange, placeholder = "Buscar...", singleSelect = false }: MultiSelectSearchProps) {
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
    if (singleSelect) {
      onChange([id])
      setIsOpen(false)
    } else {
      if (selectedValues.includes(id)) {
        onChange(selectedValues.filter(val => val !== id))
      } else {
        onChange([...selectedValues, id])
      }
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
        className="flex flex-wrap items-center gap-2 min-h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm ring-offset-white focus-within:outline-none focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 transition-all cursor-text dark:border-slate-800 dark:bg-slate-950 dark:ring-offset-slate-950 dark:focus-within:ring-primary"
        onClick={() => setIsOpen(true)}
      >
        {selectedOptions.map(option => (
          <span 
            key={option.id} 
            className={
              singleSelect 
                ? "flex-1 text-sm text-slate-700 dark:text-slate-200 leading-snug py-1 px-1"
                : "flex items-center gap-1 rounded-full bg-primary/10 text-primary px-3 py-1.5 text-xs text-left"
            }
          >
            <span className={singleSelect ? "" : "flex-1 leading-snug"}>{option.label}</span>
            {!singleSelect && (
              <button
                type="button"
                className="rounded-full hover:bg-primary/20 p-1 transition-colors shrink-0"
                onClick={(e) => removeOption(e, option.id)}
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        ))}
        {!(singleSelect && selectedOptions.length > 0) && (
          <div className="flex items-center flex-1 min-w-[120px]">
            <Search className="h-4 w-4 text-slate-400 mr-2" />
            <input
              type="text"
              className="flex-1 bg-transparent outline-none placeholder:text-slate-400 text-sm"
              placeholder={selectedOptions.length === 0 ? placeholder : "Buscar más..."}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setIsOpen(true)
              }}
              onFocus={() => setIsOpen(true)}
            />
          </div>
        )}
        {singleSelect && selectedOptions.length > 0 && (
          <button
            type="button"
            className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 p-1 shrink-0 ml-auto transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              onChange([])
              setIsOpen(false)
            }}
            title="Borrar selección"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Dropdown de opciones */}
      {isOpen && (
        <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 shadow-lg p-1">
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
                      ? "bg-primary/10 text-primary font-medium" 
                      : "hover:bg-slate-100 dark:hover:bg-slate-800"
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
