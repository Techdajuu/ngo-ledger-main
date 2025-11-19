import { useState, useCallback } from "react";
import { Upload, X, File } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FileUploadProps {
  onFileSelect: (file: File | null) => void;
  accept?: string;
  maxSize?: number; // in MB
  multiple?: boolean; // Allow multiple file selection
  alwaysShow?: boolean; // Always show upload area even after file selection
}

export const FileUpload = ({
  onFileSelect,
  accept = "*",
  maxSize = 5,
  multiple = false,
  alwaysShow = false,
}: FileUploadProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);

  const validateFile = (file: File): boolean => {
    if (file.size > maxSize * 1024 * 1024) {
      setError(`File size must be less than ${maxSize}MB`);
      return false;
    }
    setError("");
    return true;
  };

  const handleFile = (file: File) => {
    if (validateFile(file)) {
      if (!multiple) {
        setFile(file);
      }
      onFileSelect(file);
      // Reset input for multiple file selection
      if (multiple || alwaysShow) {
        const input = document.getElementById('file-upload') as HTMLInputElement;
        if (input) input.value = '';
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      if (multiple) {
        // Handle multiple files
        Array.from(files).forEach((file) => handleFile(file));
      } else {
        // Handle single file
        handleFile(files[0]);
      }
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      if (multiple) {
        Array.from(files).forEach((file) => handleFile(file));
      } else {
        handleFile(files[0]);
      }
    }
  }, [multiple]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const removeFile = () => {
    setFile(null);
    onFileSelect(null);
    setError("");
  };

  return (
    <div className="space-y-2">
      {(!file || alwaysShow) ? (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`
            border-2 border-dashed rounded-lg p-6 text-center cursor-pointer
            transition-colors
            ${
              isDragging
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            }
          `}
        >
          <input
            type="file"
            onChange={handleChange}
            accept={accept}
            className="hidden"
            id="file-upload"
            multiple={multiple}
          />
          <label htmlFor="file-upload" className="cursor-pointer">
            <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">
              Drag and drop or click to upload
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Max size: {maxSize}MB
            </p>
          </label>
        </div>
      ) : (
        <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/50">
          <div className="flex items-center gap-2">
            <File className="h-4 w-4" />
            <span className="text-sm truncate">{file.name}</span>
            <span className="text-xs text-muted-foreground">
              ({(file.size / 1024).toFixed(1)} KB)
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={removeFile}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
};
